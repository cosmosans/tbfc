/** Reassemble an oversized venue's exact GLB bytes before parsing it. */
export async function loadSplitGlb(parts: string[]) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const buffers = await Promise.all(parts.map(async url => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Could not load stadium asset: ${response.status} ${url}`)
    return new Uint8Array(await response.arrayBuffer())
  }))
  const total = buffers.reduce((size, buffer) => size + buffer.byteLength, 0)
  const glb = new Uint8Array(total)
  let offset = 0
  for (const buffer of buffers) {
    glb.set(buffer, offset)
    offset += buffer.byteLength
  }
  return new GLTFLoader().parseAsync(glb.buffer, '')
}
