import { renderToString } from 'react-dom/server'
import { writeFileSync, readFileSync } from 'node:fs'
import { App } from './app'
;(globalThis as any).matchMedia = () => ({ matches: false })
const css = readFileSync('src/style.css', 'utf8').replace(/\n\s*/g, '')
writeFileSync(process.argv[2], `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The red thread - a concept by Ahmed Alshafee</title><meta name="description" content="A shop’s unwritten rules, pulled out of its old messages and tied to the EU law behind them. When the law changes, the thread snaps."><link rel="icon" href="data:,"><link rel="preload" href="/thread/a/slab.woff2" as="font" type="font/woff2" crossorigin><style>${css}</style></head><body><div id="root">${renderToString(<App />)}</div><script type="module" src="/thread/app.js"></script></body></html>`)
