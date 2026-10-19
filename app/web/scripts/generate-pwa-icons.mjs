import path from "node:path"

import sharp from "sharp"

const root = process.cwd()
const source = path.join(root, "public", "icons", "trocai-mark.svg")
const destination = path.join(root, "public", "icons")

// O SVG já desenha a marca dentro de 60% do quadro (zona segura dos ícones
// maskable), então os quatro tamanhos saem do mesmo arquivo, sem recorte.
async function renderIcon(filename, size) {
  await sharp(source, { density: 384 })
    .resize(size, size)
    .flatten({ background: "#0B6B53" })
    .png()
    .toFile(path.join(destination, filename))
}

await Promise.all([
  renderIcon("icon-192x192.png", 192),
  renderIcon("icon-512x512.png", 512),
  renderIcon("icon-maskable-512x512.png", 512),
  renderIcon("apple-touch-icon.png", 180),
])
