"""Refresh the standalone HTML after editing the companion CSS or JavaScript."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
page = root.parent / 'static-peach-ident.html'
html = page.read_text()
assets = [('style.css', 'style'), ('render-settings.js', 'script'), ('renderer.js', 'script'), ('timeline.js', 'script'), ('playground.js', 'script')]
for filename, tag in assets:
    source = (root / filename).read_text()
    if f'</{tag}' in source.lower():
        raise ValueError(f'Unexpected closing tag in {filename}')
    block = f'<!-- bundled:{filename} -->\n<{tag}>\n{source}\n</{tag}>\n<!-- /bundled:{filename} -->'
    pattern = rf'<!-- bundled:{re.escape(filename)} -->.*?<!-- /bundled:{re.escape(filename)} -->'
    if re.search(pattern, html, flags=re.S):
        html = re.sub(pattern, lambda _: block, html, flags=re.S)
    else:
        old = (f'<link rel="stylesheet" href="./static-peach-ident/{filename}">' if tag == 'style'
               else f'<script src="./static-peach-ident/{filename}"></script>')
        if old not in html:
            raise ValueError(f'Missing asset slot: {filename}')
        html = html.replace(old, block)
page.write_text(html)
print(f'Bundled {len(assets)} assets into {page.name} ({len(html.encode())} bytes)')
