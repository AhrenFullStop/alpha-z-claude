// Runs tests and judges them. (`mp iphone` wants Safari's engine: npx playwright install webkit) Starts the servers they need, stops them again, and gives a failed test one more try by itself.
//   node tests/run.mjs story 1 2        story tests, side by side (all of them without numbers, two at a time)
//   node tests/run.mjs mp               two players, bad line included, and one whole match
//   node tests/run.mjs built            the built game in dist/ (or only built-story, built-royale, built-mp, built-online)
//   node tests/run.mjs smoke            only: does the built game start, both pages of it
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE), [kind, ...args] = process.argv.slice(2); fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
export const STORY = [...Array.from({ length: 18 }, (_, i) => String(i + 1)), 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7'];
/** What has to be in the last lines of a story test. "No error" alone is not enough: it has to get where it was going. */
const ENDS = { 1: /\] ch0 done \|/, 2: /\] ch1 done \|/, 3: /\] ch2 done \|/, 4: /\] shift \|.*shiftok/, 5: /\] ch4 done \|/, 6: /\] ch5 done \|/, 7: /\] ch6 done \|/, 8: /\] after, area 6 .*Go in to Mara/, 9: /\] after, area 7 .*Shut the valves/, 10: /\] site 2 day 1 /, 11: /\] took quarry /, 12: /^t\d+ v .* hp /m, 13: /^over after \d+ s/m, 14: /^over after \d+ s/m, 15: /^over after \d+ s/m, 16: /^over after \d+ s/m, 17: /\] c5vent done \|/, 18: /\] after, area 6 .*Go in to Mara/, q1: /\] end \|.*c7night/, q2: /\] end \|.*c7night/, q3: /\] home \|.*homeward/, q4: /\] home \|.*homeward/, q5: /\] after, site 0 .*after0/, q6: /\] after, site 7 .*after7/, q7: /day 5 null .* locked false/ };
const WRONG = /FAIL|NOT done|PAGEERR|PERR|TypeError|CRASH/, has = (...L) => t => L.map(r => r.test(t) ? '' : 'missing: ' + r).filter(Boolean).join(', ');
const TESTS = {
  'two-land': { f: 'mp/two-land.cjs', s: 110, ok: has(/join true/, /pointing true/, /HUMAN.*HUMAN/) },
  'two-mark': { f: 'mp/two-mark.cjs', s: 120, ok: t => has(/join true/, /pointing true/, /landed true/, /taken back 0,0/)(t) || (m => !m || m.slice(1).map(Number).some(v => !(v < 6)) ? 'the partners did not go to the mark' : '')(t.match(/after \[ ([\d.]+), ([\d.]+) \]/)) },
  bar: { f: 'mp/bar.cjs', s: 220, ok: has(/the same true/) },
  talk: { f: 'mp/talk.cjs', s: 200, ok: t => has(/join true/, /heard true/, /safer way begins true/, /safer way ends true/)(t) || (+(t.match(/seen by the other ([\d.]+)/)?.[1] ?? 0) > 2 ? '' : 'nobody saw him walk') },
  iphone: { f: 'mp/iphone.cjs', s: 300, ok: has(/started .*"webgl":true/, /fingers work true errors 0/) },
  match: { f: 'mp/match.cjs', s: 240, ok: t => has(/^ended \d/m)(t) || (/^! /m.test(t) ? 'an error on the page' : '') },
  'built-doors': { f: 'built-doors.cjs', s: 250, ok: has(/title/, /lobby/, /errors \[\] bad \[\]/) },
  'built-graphics': { f: 'built-graphics.cjs', s: 260, ok: has(/came up/, /draws the older way true/) },
  'built-graphics-mp': { f: 'built-graphics.cjs', a: ['mp'], s: 260, ok: has(/came up/, /draws the older way true/) },
  'built-story': { f: 'built-story.cjs', s: 300, ok: has(/errors \[\] bad \[\]/, /lost false/) },
  'built-royale': { f: 'built-royale.cjs', s: 300, ok: has(/errors 0/, /\d+ ?alive/) },
  'built-online': { f: 'built-online.cjs', s: 480, ok: t => has(/room says (.+\||\|play\|)/)(t) || (/^! /m.test(t) ? 'an error on the page' : '') },
  'online-royale': { f: 'online-royale.cjs', a: ['40'], s: 560, ok: has(/fifty people over the real relay: good/) },
  'built-mp': { f: 'built-mp.cjs', s: 420, ok: t => has(/hud play\|/, /map pictures \d{3}/)(t) || (/^! /m.test(t) ? 'an error on the page' : '') },
};
const up = [], wait = ms => new Promise(r => setTimeout(r, ms)), node = process.execPath;
const serve = async (args, url, env = {}) => { const log = fs.openSync(path.join(HERE, 'out', `server-${up.length}.log`), 'w'), p = spawn(node, args, { cwd: ROOT, detached: true, stdio: ['ignore', log, log], env: { ...process.env, ...env } }); up.push(p); for (let i = 0; i < 240; i++) { if (p.exitCode !== null) throw new Error('a server did not start: ' + args.join(' ')); try { await fetch(url); return; } catch { await wait(500); } } throw new Error('no answer from ' + url); };
const stop = () => { for (const p of up) try { process.kill(-p.pid); } catch { /* gone already */ } }; process.on('exit', stop); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const vite = (...a) => ['node_modules/vite/bin/vite.js', ...a, '--host', '127.0.0.1', '--strictPort'];
const play = (file, arg, secs) => new Promise(done => { let t = ''; const p = spawn('xvfb-run', ['-a', '-s', '-screen 0 1600x1000x24', node, path.join(HERE, file), ...arg], { cwd: HERE, detached: true }); const end = setTimeout(() => { t += `\nFAIL took longer than ${secs} s`; try { process.kill(-p.pid, 'SIGKILL'); } catch { /* gone already */ } }, secs * 1000); for (const s of [p.stdout, p.stderr]) s.on('data', d => { t += d; }); p.on('close', () => { clearTimeout(end); done(t); }); p.on('error', e => { clearTimeout(end); done('FAIL ' + e.message); }); });
const once = async n => { const T = TESTS[n] ?? { f: 'story/page.cjs', a: [n], s: 210, ok: has(ENDS[n]) }, t0 = Date.now(), text = await play(T.f, T.a ?? [], T.s), bad = text.match(WRONG)?.[0] ?? T.ok(text); /* worth a word, but nobody else's server may stop a release */ for (const m of text.matchAll(/(a room|a friend|beside the match) in the online room.*?: .*|online (?:android|iphone) .*/g)) console.log((/: true|^online /.test(m[0]) ? '' : process.env.GITHUB_ACTIONS ? '::warning::' : '') + m[0]); return { n, bad, text, s: Math.round((Date.now() - t0) / 1000) }; };
const says = r => console.log(`${r.bad ? 'FAILED' : 'passed'}  ${r.n}  ${r.s} s${r.bad ? '  ' + r.bad : ''}`);
async function group(names, side) { const bad = [], todo = [...names], lost = []; await Promise.all(Array.from({ length: side }, async (_, i) => { await wait(i * 2000); while (todo.length) { const r = await once(todo.shift()); says(r); if (r.bad) lost.push(r); } }));
  /* a slow moment on the machine is not a fault in the game: once more, with nothing else going on */ for (const r of lost) { console.log(r.text.slice(-2500)); const q = await once(r.n); console.log('once more, alone:'); says(q); if (q.bad) { console.log(q.text.slice(-4000)); bad.push(q.n); } else if (process.env.GITHUB_ACTIONS) console.log(`::warning::${r.n} only passed the second time (${r.bad})`); } return bad; }
let bad = []; try {
  if (kind === 'story') { const L = args.length ? args : STORY; for (const n of L) if (!ENDS[n]) throw new Error('no such story test: ' + n); await serve(vite('--port', '5199'), 'http://127.0.0.1:5199/src/main.ts'); bad = await group(L, 2); }
  else if (kind === 'mp') { await serve(vite('--port', '5197'), 'http://127.0.0.1:5197/src/mp/main.ts'); await serve(['node_modules/@purrnet/vite/bin/purr-relay.mjs'], 'http://127.0.0.1:5280/'); bad = await group(args.length ? args : ['two-land', 'two-mark', 'talk', 'bar', 'match'], 1); }
  else if (kind === 'built' || kind === 'smoke') { await serve(vite('preview', '--port', '5198'), 'http://127.0.0.1:5198/'); bad = await group(kind === 'smoke' ? ['built-doors'] : args.length ? args : ['built-story', 'built-royale', 'built-mp', 'built-online'], 1); }
  else throw new Error('story, mp, built or smoke?');
} catch (e) { console.log('FAILED ', e.message); bad.push('set-up'); for (const f of fs.readdirSync(path.join(HERE, 'out')).filter(f => f.startsWith('server-'))) console.log(f, fs.readFileSync(path.join(HERE, 'out', f), 'utf8').slice(-1500)); }
console.log(bad.length ? `NOT GOOD: ${bad.join(', ')}` : 'all good'); process.exit(bad.length ? 1 : 0);
