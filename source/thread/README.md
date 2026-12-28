# The red thread

A shop's unwritten rules, pulled out of its old messages and hung from the EU law behind them. When the law changes, the thread snaps.

Live: https://direction.vindevs.xyz/thread/

- `src/engine.ts` reads messages, keeps the newest rule on each subject, and holds it against the law on any day.
- `src/laws.ts` has the law, copied word for word from EUR-Lex with the day each version started and stopped.
- `src/hang.ts` is the yarn: it swings, snaps, frays and gets tied again.
- `connector.ts` runs the same engine as a connector for Claude, on your own computer. Give it a folder with a ChatGPT export, a list of messages in JSON, or a text file with lines like `2023-10-03 Elias: To cancel they email us.`
- `test.ts` writes 20,000 made-up shops whose answers are known, and compares.

```
npm install
npm test
npm start -- /path/to/folder
```

It has three tools: `rules`, `out_of_date` and `law_changes`. Your files stay on your computer. The rules it finds go to Claude when Claude asks for them.

The reader is plain code that knows eight subjects an online shop deals with. The shop is made up. EU countries write directives into their own law, so words and dates can differ. An example, not legal advice, and not an official Helsinki AI Labs project.

By Ahmed Alshafee.
