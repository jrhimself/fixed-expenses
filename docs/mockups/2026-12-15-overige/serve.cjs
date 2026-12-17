// A static server for this mockup, no dependencies: `node serve.cjs` and open http://localhost:8797/2026-12-15-overige/.
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

// One folder up: the fonts of the first mockup are shared.
const root = path.join(__dirname, '..')
const port = Number(process.argv[2] || 8797)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    let file = path.normalize(path.join(root, decodeURIComponent(url.pathname)))
    if (!file.startsWith(root)) return res.writeHead(403).end()
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
    fs.readFile(file, (err, data) => {
      if (err) return res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Niet gevonden')
      res
        .writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
        .end(data)
    })
  })
  .listen(port, () => console.log(`Mockup Vaste Lasten, Overige: http://localhost:${port}/2026-12-15-overige/`))
