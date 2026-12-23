// Local preview. No server code is needed on GitHub Pages.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const port = Number(process.env.PORT || 4173)
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
}
export const server = createServer(async (req, res) => {
  const path =
    new URL(req.url, 'http://localhost').pathname.replace(/^\/(bakery\/)?/, '') || 'index.html'
  try {
    if (!/^(index\.html|(assets|src|styles)\/[\w./-]+)$/.test(path) || path.includes('..'))
      throw Error()
    const file = await readFile(new URL(path, import.meta.url))
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'text/plain' })
    res.end(file)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(port, '127.0.0.1', () => console.log('Open http://127.0.0.1:' + port + '/bakery/'))
