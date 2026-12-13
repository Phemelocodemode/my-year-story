// Makes sam-export.json: a small, fully made-up chat export used by the example and the tests.
import fs from 'node:fs';
const said = [
  ['2026-01-18T22:41', 'First loaf', "hi so my gran gave me her old bread tin and I have never baked anything in my life. where do I even start"],
  ['2026-01-18T23:58', 'First loaf', "ok it came out like a brick. an actual brick. my brother tapped it on the table and laughed"],
  ['2026-02-07T21:15', 'Second try', "brick number two. honestly I think the tin is disappointed in me"],
  ['2026-03-14T01:12', 'Cannot sleep', "I can't sleep so I'm baking again. at my gran's the kitchen light was always on. I used to fall asleep to it. my place just feels dark"],
  ['2026-04-04T07:30', 'It rose', "IT ROSE. it actually rose. I'm sitting on the kitchen floor looking at the oven like it's a tv"],
  ['2026-04-04T07:44', 'It rose', "honestly the smell is beautiful. the whole house smells like being seven"],
  ['2026-06-20T19:05', 'Neighbours', "gave a loaf to the man at number 12 and he said it tasted like something he forgot. that was a beautiful thing to say"],
  ['2026-08-11T20:20', 'A table at the market', "there's a free table at the Saturday market and honestly I'm scared nobody will come"],
  ['2026-08-29T13:37', 'We sold out', "we sold out. fourteen loaves. I kept one back for my brother and he cried, he says he didn't but he did"],
  ['2026-08-29T13:40', 'We sold out', "what a beautiful day, honestly"],
  ['2026-10-03T18:02', 'Planning', "how do I do a spreadsheed for flour costs. spreadsheed. you know what I mean"],
  ['2026-12-06T04:50', 'Before the market', "it's ten to five and the kitchen light is on and I just realised it's me. I'm the one who keeps it on now"],
  ['2026-12-06T04:56', 'Before the market', "next year I want a second oven and a proper sign. and I want to teach my brother the recipe"],
];
const small = ['how long should dough rest in winter', 'honestly is this flour ok', 'what temperature again', 'can I freeze half of it', 'honestly that worked, thanks', 'how do I know it is done'];
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let n = 0; const chats = new Map();
const add = (at, name, text) => { const t = new Date(at + ':00Z'); const c = chats.get(name) || { uuid: id(++n), name, created_at: t.toISOString(), chat_messages: [] }; chats.set(name, c);
  c.chat_messages.push({ uuid: id(++n), sender: 'human', created_at: t.toISOString(), text, content: [{ type: 'text', text }] }, { uuid: id(++n), sender: 'assistant', created_at: new Date(+t + 2e4).toISOString(), text: 'Let us work it out together.', content: [{ type: 'text', text: 'Let us work it out together.' }] }); };
for (const s of said) add(...s);
for (let d = 0; d < 320; d++) { const day = new Date(Date.UTC(2026, 0, 18 + d)), k = (d * 7919) % 10; if (d > 190 && d < 232 ? false : k > 4) continue; for (let i = 0; i <= (d * 31) % 4 + (d > 190 && d < 232 ? 9 : 0); i++) add(`${day.toISOString().slice(0, 10)}T${String(16 + i % 6).padStart(2, '0')}:${String((d * 13 + i * 7) % 60).padStart(2, '0')}`, `Baking notes ${day.toISOString().slice(0, 7)}`, small[(d + i) % small.length]); }
fs.writeFileSync(new URL('./sam-export.json', import.meta.url), JSON.stringify([...chats.values()]));
