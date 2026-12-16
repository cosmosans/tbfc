"""Encode embedded glTF textures with EXT_texture_webp.

Lossless by default. Optional high-quality encoding preserves texture dimensions;
geometry and material settings are always untouched.
"""
from pathlib import Path
import concurrent.futures
import json
import shutil
import struct
import subprocess
import tempfile


def compress_file(path, color_quality=None, data_quality=None):
    path = Path(path)
    encoder = shutil.which('cwebp') or next((str(p) for p in [Path('/opt/homebrew/bin/cwebp'), Path('/usr/local/bin/cwebp')] if p.exists()), None)
    if not encoder:
        print('WebP encoder unavailable; keeping the lossless PNG export.', flush=True)
        return None
    raw = path.read_bytes()
    length, kind = struct.unpack_from('<II', raw, 12)
    assert raw[:4] == b'glTF' and kind == 0x4E4F534A
    document = json.loads(raw[20:20 + length])
    binary_offset = 20 + length + 8
    binary = raw[binary_offset:]
    images = document.get('images', [])
    if not images or (color_quality is None and data_quality is None and all(image['mimeType'] == 'image/webp' for image in images)):
        return None
    color_textures = set()
    data_textures = set()
    def textures_in(value, key=''):
        if isinstance(value, dict):
            if key.endswith('Texture') and 'index' in value:
                (color_textures if key in {'baseColorTexture', 'emissiveTexture'} else data_textures).add(value['index'])
            for child_key, child in value.items():
                textures_in(child, child_key)
        elif isinstance(value, list):
            for child in value:
                textures_in(child, key)
    textures_in(document.get('materials', []))
    def image_for(index):
        texture = document['textures'][index]
        return texture.get('source', texture.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
    color_images = {image_for(i) for i in color_textures} - {image_for(i) for i in data_textures}
    views = document['bufferViews']
    with tempfile.TemporaryDirectory(prefix='gulch-webp-') as temporary:
        temporary = Path(temporary)
        def convert(item):
            index, image = item
            view = views[image['bufferView']]
            start = view.get('byteOffset', 0)
            original = binary[start:start + view['byteLength']]
            source = temporary / f'{index}.png'
            target = temporary / f'{index}.webp'
            source.write_bytes(original)
            quality = color_quality if index in color_images else data_quality
            encoding = ['-lossless'] if quality is None else ['-q', str(quality), '-alpha_q', '100', '-sharp_yuv']
            subprocess.run([encoder, '-quiet', *encoding, '-exact', '-m', '6', str(source), '-o', str(target)], check=True)
            encoded_image = target.read_bytes()
            # Flat/data maps are often smaller with the existing lossless WebP.
            if image['mimeType'] == 'image/webp' and len(original) < len(encoded_image):
                encoded_image = original
            return image['bufferView'], encoded_image
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            replacements = dict(pool.map(convert, enumerate(images)))
    packed = bytearray()
    for index, view in enumerate(views):
        start = view.get('byteOffset', 0)
        payload = replacements.get(index, binary[start:start + view['byteLength']])
        packed.extend(b'\0' * (-len(packed) % 4))
        view['byteOffset'], view['byteLength'] = len(packed), len(payload)
        packed.extend(payload)
    for image in images:
        image['mimeType'] = 'image/webp'
    for texture in document.get('textures', []):
        if 'source' in texture:
            texture.setdefault('extensions', {})['EXT_texture_webp'] = {'source': texture.pop('source')}
    for key in ['extensionsUsed', 'extensionsRequired']:
        extensions = document.setdefault(key, [])
        if 'EXT_texture_webp' not in extensions:
            extensions.append('EXT_texture_webp')
    document['buffers'][0]['byteLength'] = len(packed)
    encoded = json.dumps(document, separators=(',', ':'), ensure_ascii=False).encode()
    encoded += b' ' * (-len(encoded) % 4)
    packed.extend(b'\0' * (-len(packed) % 4))
    result = struct.pack('<4sII', b'glTF', 2, 28 + len(encoded) + len(packed))
    result += struct.pack('<II', len(encoded), 0x4E4F534A) + encoded
    result += struct.pack('<II', len(packed), 0x004E4942) + packed
    temporary_output = path.with_suffix('.webp-export.tmp')
    temporary_output.write_bytes(result)
    temporary_output.replace(path)
    stats = {'before_bytes': len(raw), 'after_bytes': len(result), 'webp_images': len(images),
             'color_quality': color_quality, 'data_quality': data_quality, 'dimensions_preserved': True}
    print('VENUE_TEXTURE_COMPRESSION', json.dumps(stats), flush=True)
    return stats


if __name__ == '__main__':
    compress_file(Path(__file__).resolve().parent / 'the-gulch.glb')
