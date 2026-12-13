#!/usr/bin/env node
// my-year-story: reads a Claude chat export, finds and counts things in it,
// checks quotes, and builds the page. No dependencies. Makes no network calls.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HELP = `Usage: node story.mjs <command> --work <folder> [...]

  read <export.zip|conversations.json ...> --work W [--year 2026] [--from 2026-01-01] [--to 2026-12-31] [--tz Africa/Johannesburg]
        Merge one or more exports. Writes W/messages.json, W/stats.json and W/months/*.md
  find <regex> --work W [--max 20] [--around 250] [--from D] [--to D] [--all]
        Search the person's own messages (--all also searches Claude's replies)
  moments --work W [--max 60]          Messages most likely to matter (a starting point, not a verdict)
  count <word or phrase> [...] --work W  Exact whole-word counts; join spellings with |, e.g. "okay|ok"
  chat <chat number> --work W [--cap 1200]  Read one chat, both sides
  check <story.json> --work W          Every quote must exist in the person's own messages
  build <story.json> --work W --out page.html   Runs the checks, then writes the page`;

/* ---------- arguments ---------- */
const argv = process.argv.slice(2), cmd = argv.shift(), opt = {}, rest = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { const k = argv[i].slice(2); opt[k] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; }
  else rest.push(argv[i]);
}
const die = m => { console.error('ERROR: ' + m); process.exit(1); };
const W = typeof opt.work === 'string' ? opt.work : 'story-work';
const num = (v, d) => { const n = Number(v); return v === undefined || v === true || !Number.isFinite(n) ? d : n; };
const jread = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { die(`could not read ${f}: ${e.message}`); } };
const load = () => fs.existsSync(path.join(W, 'messages.json')) ? jread(path.join(W, 'messages.json')) : die(`no ${W}/messages.json. Run "read" first.`);

/* ---------- reading exports ---------- */
function unzip(buf, want) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) die('that file is not a readable zip');
  let n = buf.readUInt16LE(e + 10), p = buf.readUInt32LE(e + 16); const out = [];
  if (p === 0xffffffff) die('this zip is over 4 GB. Unzip it and pass conversations.json instead.');
  while (n-- > 0 && buf.readUInt32LE(p) === 0x02014b50) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    if (want.test(name)) {
      const s = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), raw = buf.subarray(s, s + size);
      out.push(method === 8 ? zlib.inflateRawSync(raw) : raw);
    }
    p += 46 + nl + xl + cl;
  }
  return out;
}
function loadExport(f) {
  if (!fs.existsSync(f)) die(`file not found: ${f}`);
  const buf = fs.readFileSync(f), isZip = buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50;
  const parts = isZip ? unzip(buf, /(^|\/)conversations[^/]*\.json$/i) : [buf];
  if (!parts.length) die(`${path.basename(f)} has no conversations.json inside. Export again and make sure conversations are included.`);
  return parts.flatMap(b => {
    let j; try { j = JSON.parse(b.toString('utf8')); } catch { die(`${path.basename(f)} is not valid JSON`); }
    const a = Array.isArray(j) ? j : j.conversations;
    if (!Array.isArray(a) || (a.length && !a.some(c => Array.isArray(c.chat_messages)))) die(`${path.basename(f)} is not a Claude chat export. If it is a list of download links, open the "conversations" link while signed in and pass that file.`);
    return a;
  });
}
const textOf = m => (m.content || []).filter(b => b.type === 'text').map(b => b.text || '').join('\n').trim() || (m.text || '').trim();

function read() {
  if (!rest.length) die('give me at least one export file');
  const chats = new Map();
  for (const f of rest) for (const c of loadExport(f)) {
    const o = chats.get(c.uuid) || { name: c.name, msgs: new Map() };
    for (const m of c.chat_messages || []) o.msgs.set(m.uuid, m);
    o.name = c.name || o.name; chats.set(c.uuid, o);
  }
  const tz = typeof opt.tz === 'string' ? opt.tz : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  let fmt; try { fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch { die(`unknown time zone "${tz}". Use a name like Africa/Johannesburg.`); }
  const local = d => { const o = Object.fromEntries(fmt.formatToParts(d).map(x => [x.type, x.value])); return `${o.year}-${o.month}-${o.day} ${o.hour}:${o.minute}`; };
  const all = [];
  for (const c of chats.values()) for (const m of c.msgs.values()) {
    const t = Date.parse(m.created_at); if (!t) continue;
    all.push({ t, at: local(t), me: m.sender === 'human', name: c.name || 'Untitled', key: c, text: textOf(m) });
  }
  if (!all.length) die('no messages found in there');
  all.sort((a, b) => a.t - b.t);
  const year = opt.year && opt.year !== true ? String(opt.year) : all.at(-1).at.slice(0, 4);
  const from = typeof opt.from === 'string' ? opt.from : `${year}-01-01`, to = typeof opt.to === 'string' ? opt.to : `${year}-12-31`;
  const kept = all.filter(m => m.at.slice(0, 10) >= from && m.at.slice(0, 10) <= to);
  if (!kept.length) die(`no messages between ${from} and ${to}. The export covers ${all[0].at} to ${all.at(-1).at}.`);
  const ids = new Map(), titles = [];
  for (const m of kept) { if (!ids.has(m.key)) { ids.set(m.key, ids.size + 1); titles.push(m.name); } m.chat = ids.get(m.key); delete m.key; delete m.name; }

  const mine = kept.filter(m => m.me), days = {}, hours = Array(24).fill(0), nights = new Set(); let est = 0, last = 0;
  for (const m of mine) { const d = m.at.slice(0, 10), h = +m.at.slice(11, 13); days[d] = (days[d] || 0) + 1; hours[h]++; if (h < 4) nights.add(d); }
  for (const m of kept) { if (last) { const g = m.t - last; if (g < 15 * 6e4) est += g; } last = m.t; }
  const next = d => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
  const list = Object.keys(days).sort(); let best = { days: 0 }, run = 0, start;
  for (let i = 0; i < list.length; i++) { if (i && next(list[i - 1]) === list[i]) run++; else { run = 1; start = list[i]; } if (run > best.days) best = { days: run, from: start, to: list[i] }; }
  const first = list[0]?.slice(0, 8) + '01'; let heat = '';
  if (list.length) for (let d = first; d <= list.at(-1); d = next(d)) { const n = days[d] || 0; heat += n === 0 ? 0 : n < 10 ? 1 : n < 30 ? 2 : n < 60 ? 3 : 4; }
  const stats = {
    tz, from: mine[0]?.at, to: mine.at(-1)?.at, chats: ids.size, messages: mine.length, activeDays: list.length, longestStreak: best,
    hoursEstimate: Math.round(est / 36e5), nightsAfterMidnight: nights.size, busiestHour: hours.indexOf(Math.max(...hours)),
    busiestDay: list.length ? list.reduce((a, b) => days[b] > days[a] ? b : a) : null, blankMessages: mine.filter(m => !m.text).length,
    topPhrases: phrases(mine), heatStart: first, heat,
  };
  fs.mkdirSync(path.join(W, 'months'), { recursive: true });
  for (const f of fs.readdirSync(path.join(W, 'months'))) if (/^\d{4}-\d\d\.md$/.test(f)) fs.rmSync(path.join(W, 'months', f));
  fs.writeFileSync(path.join(W, 'messages.json'), JSON.stringify({ titles, messages: kept }));
  fs.writeFileSync(path.join(W, 'stats.json'), JSON.stringify(stats, null, 1));
  const months = {}; let prev;
  for (const m of mine) { if (!m.text) continue; const k = m.at.slice(0, 7), o = months[k] ||= []; if (prev !== m.chat || !o.length) o.push(`\n## [${m.chat}] ${titles[m.chat - 1]}`); prev = m.chat; const t = m.text.replace(/\s+/g, ' '); o.push(`${m.at.slice(5)}  ${t.length > 700 ? t.slice(0, 700) + ` (+${t.length - 700} more)` : t}`); }
  for (const [k, o] of Object.entries(months)) fs.writeFileSync(path.join(W, 'months', k + '.md'), o.join('\n').trim() + '\n');
  const { heat: _, topPhrases, ...show } = stats;
  console.log(JSON.stringify(show, null, 1)); console.log('top phrases:', topPhrases.map(p => p.join(' ')).join(' | '));
  for (const [k, o] of Object.entries(months)) console.log(`${W}/months/${k}.md  ${Math.round(o.join('\n').length / 1000)}K characters`);
}

const words = s => s.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu) || [];
const STOP = new Set(`a an the and or but if so to of in on at for with from by as is are was were be been being am i i'm im me my you your it it's its this that these those there here he she they them his her we us our not no do does did don't dont have has had can could will would should just like what when where which who how why then than too very up out about into over all any some more one also get got go going know think want need make yes yeah okay ok let me please because other something thing things time really even still now see say said them`.split(/\s+/));
function phrases(mine) {
  const c = new Map(), add = k => c.set(k, (c.get(k) || 0) + 1);
  for (const m of mine) { if (m.text.length > 4000) continue; const w = words(m.text); for (let i = 0; i < w.length; i++) { if (!STOP.has(w[i]) && w[i].length > 2 && !/^\d+$/.test(w[i])) add(w[i]); if (w[i + 1]) { add(w[i] + ' ' + w[i + 1]); if (w[i + 2]) add(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]); } } }
  return [...c].filter(([k]) => { const a = k.split(' '); return a.length === 1 || a.some(x => !STOP.has(x)) || /^(you know|i think|i mean|and all that|or something)$/.test(k); }).sort((a, b) => b[1] - a[1]).slice(0, 60);
}

/* ---------- looking around ---------- */
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const snip = (t, i, a) => (i > a ? '…' : '') + t.slice(Math.max(0, i - a), i + a).replace(/\s+/g, ' ') + (t.length > i + a ? '…' : '');
const inRange = m => (typeof opt.from !== 'string' || m.at.slice(0, 10) >= opt.from) && (typeof opt.to !== 'string' || m.at.slice(0, 10) <= opt.to);
function find() {
  const { messages } = load(); let r; try { r = new RegExp(rest.join(' '), 'iu'); } catch (e) { die('bad search pattern: ' + e.message); }
  const hit = messages.filter(m => (m.me || opt.all) && inRange(m) && r.test(m.text)), max = num(opt.max, 20);
  console.log(`${hit.length} messages match${hit.length > max ? `, showing ${max}` : ''}`);
  for (const m of hit.slice(0, max)) console.log(`\n${m.at} [${m.chat}]${m.me ? '' : ' (Claude)'} ${snip(m.text, m.text.search(r), num(opt.around, 250))}`);
}
function moments() {
  const { messages } = load(), strong = /\b(proud|grateful|thankful|thank god|blessed|first time|never thought|never imagined|can't believe|cant believe|scared|afraid|terrified|lonely|alone|miss (my|home|him|her|them)|dream|growing up|when i was|my (mom|mum|mother|dad|father|parents|gran\w*|brother|sister|friends?)|got (the|a) (job|offer)|graduat\w*|passed|accepted|finally|home|beautiful|happy|cried|crying|laugh\w*|one day|a year ago|last year|my life|story)\b/giu;
  const got = messages.filter(m => m.me && m.text && m.text.length < 6000).map(m => { const k = new Set((m.text.match(strong) || []).map(x => x.toLowerCase())), h = +m.at.slice(11, 13); return { m, s: k.size * 2 + (h < 4 ? 1.5 : 0) + (m.text.length > 250 ? 1 : 0) - (/job description|requirements|https?:\/\//i.test(m.text) ? 4 : 0) }; }).filter(x => x.s >= 2).sort((a, b) => b.s - a.s).slice(0, num(opt.max, 60)).sort((a, b) => a.m.t - b.m.t);
  for (const { m } of got) console.log(`\n${m.at} [${m.chat}] ${snip(m.text, Math.max(0, m.text.search(new RegExp(strong.source, 'iu'))), 260)}`);
}
const counter = p => new RegExp(`(?<![\\p{L}\\p{N}])(?:${p.split('|').map(x => esc(x.trim()).replace(/\\?\s+/g, '\\s+').replace(/'/g, "['’]?")).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const countOf = (msgs, p) => { const r = counter(p); return msgs.reduce((n, m) => n + (m.text.match(r) || []).length, 0); };
function count() { const mine = load().messages.filter(m => m.me); for (const p of rest) console.log(`${p}: ${countOf(mine, p).toLocaleString('en-US')}`); }
function chat() { const { titles, messages } = load(), n = num(rest[0], 0), cap = num(opt.cap, 1200); if (!titles[n - 1]) die('no chat with that number'); console.log('# ' + titles[n - 1]); for (const m of messages.filter(m => m.chat === n)) console.log(`\n${m.at} ${m.me ? 'PERSON' : 'CLAUDE'}: ${m.text ? m.text.slice(0, cap) : '(blank)'}${m.text.length > cap ? ' …' : ''}`); }

/* ---------- checks ---------- */
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, t => /\s/.test(t) ? ' ' : '').replace(/\s+/g, ' ').trim();
const strings = (o, f, at = '') => { if (typeof o === 'string') f(o, at); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k !== 'art') strings(v, f, at ? `${at}.${k}` : k); };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const TYPES = { cover: ['title', 'art'], scene: ['title|quote'], dates: ['title', 'rows'], chat: ['title', 'bubbles'], pair: ['left', 'right'], morning: ['title', 'cells'], days: ['title'], quiz: ['title', 'options', 'answer', 'bars'], quotes: ['title', 'items'], steps: ['title', 'items'], cards: ['title', 'items'], reveal: ['before', 'button', 'after', 'art'], letter: ['to', 'paragraphs'], todo: ['title', 'items'], share: ['title', 'line', 'stats'] };
function check(file) {
  const s = jread(file), bad = [], warn = []; let quotes = 0;
  if (!Array.isArray(s.slides)) die('story.json needs a "slides" list');
  const found = path.join(W, 'found.txt'), hasExport = fs.existsSync(path.join(W, 'messages.json'));
  if (!hasExport && !fs.existsSync(found)) die(`nothing to check quotes against. Run "read", or save the exact text of past chats to ${found}.`);
  const mine = hasExport ? load().messages.filter(m => m.me).map(m => ({ at: m.at, n: norm(m.text) })) : [{ n: norm(fs.readFileSync(found, 'utf8')) }];
  const tidy = new Map((s.tidied || []).map(t => [norm(t.shown || ''), norm(t.original || '')]));
  strings(s, (t, at) => {
    if (at.startsWith('tidied')) return;
    const inner = [...t.matchAll(/“([^”]+)”/g)].map(m => m[1]), key = /(^|\.)quote$/.test(at);
    if (/(^|\s)"[^"]+"/.test(t)) bad.push(`${at}: use curly quotes “ ” so the quote can be checked: ${t.slice(0, 80)}`);
    for (const q of key ? [t.replace(/[“”]/g, '')] : inner) {
      quotes++; const parts = q.split(/…|\.\.\./).map(norm).filter(Boolean).map(p => tidy.get(p) || p);
      const whole = parts.length > 1 && mine.some(m => { let i = 0; return parts.every(p => { const k = m.n.indexOf(p, i); i = k + p.length; return k >= 0; }); });
      if (whole) continue;
      const miss = parts.filter(p => !mine.some(m => (' ' + m.n + ' ').includes(' ' + p + ' ')));
      for (const p of miss) bad.push(`${at}: not in their messages: “${p}”`);
      if (!miss.length && parts.length > 1 && hasExport) bad.push(`${at}: this joins words from different messages, or in a different order. Quote one message at a time: “${q.slice(0, 90)}”`);
    }
  });
  if (hasExport) {
    const msgs = load().messages.filter(m => m.me);
    s.slides.forEach((x, i) => { for (const b of x.bars || []) { const n = countOf(msgs, b.count || b.label); if (n !== b.value) bad.push(`slides.${i}: "${b.label}" is ${n}, not ${b.value}`); } });
  } else if (s.slides.some(x => x.type === 'days' || x.type === 'quiz')) bad.push('"days" and "quiz" slides need a real export. Without one, leave exact numbers out.');
  const hex = /^#[0-9a-f]{6}$/i;
  s.slides.forEach((x, i) => {
    const at = `slides.${i} (${x.type})`; if (!TYPES[x.type]) return bad.push(`${at}: unknown type. Use one of ${Object.keys(TYPES).join(', ')}`);
    for (const k of TYPES[x.type]) if (!k.split('|').some(y => x[y] !== undefined)) bad.push(`${at}: missing ${k}`);
    for (const [bg, fg, w] of x.type === 'pair' ? [[x.left?.bg, x.left?.fg, 'left'], [x.right?.bg, x.right?.fg, 'right']] : [[x.bg, x.fg, '']]) {
      if (!hex.test(bg || '') || !hex.test(fg || '')) bad.push(`${at} ${w}: bg and fg must be colours like #1b2430`); else if (contrast(bg, fg) < 4.5) bad.push(`${at} ${w}: text is hard to read on that background (contrast ${contrast(bg, fg).toFixed(1)}, needs 4.5)`);
    }
    if (x.bgAfter || x.fgAfter) { const b = x.bgAfter || x.bg, f = x.fgAfter || x.fg; if (!hex.test(b) || !hex.test(f) || contrast(b, f) < 4.5) bad.push(`${at}: bgAfter and fgAfter must be #rrggbb colours with contrast of at least 4.5`); }
    if (x.type === 'quiz' && !(x.options || []).map(String).includes(String(x.answer))) bad.push(`${at}: answer must match one of the options exactly`);
    strings(x, (t, k) => { const lim = /title$/.test(k) ? 70 : /quote$/.test(k) ? 240 : x.type === 'letter' ? 420 : 240; if (t.length > lim) warn.push(`${at}.${k}: ${t.length} characters, may not fit on a phone (aim for ${lim})`); });
    for (const a of [x.art, x.left?.art, x.right?.art]) if (a && /<script|<foreignObject|\son\w+\s*=|(?:href|src)\s*=\s*["'](?!#)|url\((?!["']?#)/i.test(a)) bad.push(`${at}: art must be plain SVG shapes, with no scripts or outside files`);
  });
  for (const k of ['ink', 'paper', 'accent']) if (!hex.test(s.theme?.[k] || '')) bad.push(`theme.${k} must be a colour like #1b2430`);
  if (!bad.some(b => b.startsWith('theme')) && contrast(s.theme.ink, s.theme.paper) < 7) bad.push('theme.ink and theme.paper are too close. Pick a very dark and a very light colour.');
  if (s.slides[0]?.type !== 'cover') bad.push('the first slide must be a cover');
  if (s.slides.length > 22) warn.push(`${s.slides.length} slides is long. 14 to 20 works best.`);
  for (const w of warn) console.log('CHECK  ' + w); for (const b of bad) console.log('FIX    ' + b);
  console.log(bad.length ? `\n${bad.length} to fix` : `\nAll ${quotes} quotes found in their messages. ${s.slides.length} slides are OK.`);
  return { s, ok: !bad.length };
}
function build(file) {
  const { s, ok } = check(file); if (!ok) die('not built. Fix the lines above first.');
  const out = typeof opt.out === 'string' ? opt.out : 'my-year-story.html', st = path.join(W, 'stats.json');
  if (fs.existsSync(st)) { const { heat, heatStart } = jread(st); s.heat = { heat, heatStart }; }
  delete s.tidied; for (const x of s.slides) for (const b of x.bars || []) delete b.count;
  const h = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fam = f => f.replace(/[^A-Za-z0-9 ]/g, ''), d = fam(s.theme.display || 'Gabarito'), b = fam(s.theme.body || 'Figtree');
  const fill = { TITLE: h(s.title || 'My year'), LANG: h(s.lang || 'en'), DISPLAY: d, BODY: b, FONTS: h(`https://fonts.googleapis.com/css2?family=${d.replace(/ /g, '+')}:wght@600;800&family=${b.replace(/ /g, '+')}:wght@400;600;800&display=swap`), INK: s.theme.ink, PAPER: s.theme.paper, ACCENT: s.theme.accent, DATA: JSON.stringify(s).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') };
  const page = fs.readFileSync(path.join(HERE, '../assets/template.html'), 'utf8').replace(/\{\{([A-Z]+)\}\}/g, (_, k) => fill[k]);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, page);
  console.log(`Built ${path.resolve(out)} (${Math.round(page.length / 1024)} KB)`);
}

const run = { read, find, moments, count, chat, check: () => { if (!check(rest[0] || die('which story.json?')).ok) process.exit(1); }, build: () => build(rest[0] || die('which story.json?')) }[cmd];
if (!run) { console.log(HELP); process.exit(cmd && cmd !== 'help' ? 1 : 0); }
run();
