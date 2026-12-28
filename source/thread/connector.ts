// A connector for Claude (MCP over stdio). It reads your exported chats from a folder on this computer and says which rules are out of date.
// npm install && npm start -- /path/to/folder
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, extname, basename } from 'node:path'
import { check, playbook, type Message } from './src/engine'
import { CHANGES } from './src/laws'

const day = (s?: number) => new Date((s ?? 0) * 1000).toISOString().slice(0, 10)
// conversations.json from a ChatGPT export, a JSON list of messages, or plain text with one message on each line.
export function load(folder: string): Message[] {
  const out: Message[] = []
  for (const name of readdirSync(folder).sort()) {
    const file = join(folder, name), kind = extname(name); if (!statSync(file).isFile()) continue
    if (kind === '.json') {
      const data = JSON.parse(readFileSync(file, 'utf8')); if (!Array.isArray(data)) continue
      for (const c of data) {
        if (c.mapping) { for (const n of Object.values<any>(c.mapping)) { const m = n.message; if (m?.author?.role === 'user') { const text = (m.content?.parts ?? []).filter((p: unknown) => typeof p === 'string').join('\n').trim(); if (text) out.push({ id: `${name}#${m.id}`, date: day(m.create_time ?? c.create_time), who: 'You', where: c.title || 'Chat', text }) } } }
        else if (typeof c.text === 'string' && /^\d{4}-\d\d-\d\d/.test(c.date)) out.push({ id: `${name}#${out.length}`, date: c.date.slice(0, 10), who: c.who ?? 'Unknown', where: c.where ?? basename(name, kind), text: c.text })
      }
    } else if (kind === '.txt' || kind === '.md') readFileSync(file, 'utf8').split('\n').forEach((line, i) => { const m = line.match(/^(\d{4}-\d\d-\d\d)[ ,]+(?:([^:]{1,40}): )?(.+)$/); if (m) out.push({ id: `${name}#${i + 1}`, date: m[1], who: m[2] ?? 'Unknown', where: basename(name, kind), text: m[3] }) })
  }
  return out
}
const today = () => new Date().toISOString().slice(0, 10), date = z.string().regex(/^\d{4}-\d\d-\d\d$/).optional().describe('Year-month-day. Today if left out.')
export function report(folder: string, on: string) {
  return playbook(load(folder), on).map(s => { const v = check(s.found.fact, on); return { subject: s.subject, rule: s.text, ok: v.ok, why: v.why, suggestion: v.fix, law: `${v.law.name}, ${v.law.article}`, words: v.law.full, since: v.law.from, link: v.law.url, said: { who: s.found.message.who, date: s.found.message.date, text: s.found.message.text }, replaced: s.older.length } })
}
const folder = process.argv[2]
if (folder) {
  const server = new McpServer({ name: 'red-thread', version: '1.0.0' }), send = (x: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(x, null, 2) }] })
  server.registerTool('rules', { description: 'The rules this shop follows, pulled out of its own old messages, each with the EU law behind it and whether it still holds on a given day.', inputSchema: { date }, annotations: { readOnlyHint: true } }, async a => send(report(folder, a.date ?? today())))
  server.registerTool('out_of_date', { description: 'Only the rules that no longer match EU law on a given day, with why and a suggested new wording.', inputSchema: { date }, annotations: { readOnlyHint: true } }, async a => send(report(folder, a.date ?? today()).filter(r => !r.ok)))
  server.registerTool('law_changes', { description: 'The days on which one of these laws changed.', inputSchema: {}, annotations: { readOnlyHint: true } }, async () => send(CHANGES.map(l => ({ date: l.from, law: `${l.name}, ${l.article}`, plain: l.plain, link: l.url }))))
  await server.connect(new StdioServerTransport())
}
