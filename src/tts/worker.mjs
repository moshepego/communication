// The voice of the desktop program: Hebrew text to speech on this computer, with nothing sent anywhere.
// Voice: piper-he-noa (CC BY 4.0). Words without vowel marks: ReNikud (CC BY 4.0). Bundled into desktop/app/tts/worker.mjs by desktop/prepare.js.
import * as ort from 'onnxruntime-web/webgpu';
import { phonemes } from './hebrew.mjs';
import { lower } from './lower.mjs';
const HERE = new URL('./', self.location.href).href;
ort.env.wasm.wasmPaths = new URL('../asr/', HERE).href; // the same engine files as the ear
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 2) - 1)) : 1;
const open = f => ort.InferenceSession.create(HERE + f, { executionProviders: ['wasm'], extra: { session: { intra_op: { allow_spinning: '0' } } } });
const t64 = (a, dims) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), dims);
let ids;
const voice = Promise.all([open('voice.onnx'), fetch(HERE + 'voice.json').then(r => r.json())]).then(([s, c]) => { ids = c.phoneme_id_map; return s; });
voice.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e && e.message || e) }));

/* ReNikud: the sound of each letter in a text without vowel marks */
let g2p = null;
async function plain(text) {
  g2p = g2p || Promise.all([open('plain.onnx'), fetch(HERE + 'plain.json').then(r => r.json())]);
  const [s, m] = await g2p, cs = [...text];
  const inp = [m.cls_token_id, ...cs.map(c => m.vocab[c] ?? m.vocab['[UNK]'] ?? 0), m.sep_token_id].map(Number), n = inp.length;
  const out = await s.run({ input_ids: t64(inp, [1, n]), attention_mask: t64(inp.map(() => 1), [1, n]) }, ['consonant_logits', 'vowel_logits', 'stress_logits']);
  const C = out.consonant_logits, V = out.vowel_logits, S = out.stress_logits, row = (x, i) => x.data.subarray((i + 1) * x.dims[2], (i + 2) * x.dims[2]);
  const best = (r, from) => { let b = -1; for (const j of from || r.keys()) if (b < 0 || r[j] > r[b]) b = j; return b; };
  const heb = c => /[א-ת]/.test(c), hit = new Set();
  for (let i = 0; i < cs.length;) { // one stressed letter in every word
    let j = i, b = -1; for (; j < cs.length && cs[j] !== ' '; j++) if (b < 0 || row(S, j)[1] > row(S, b)[1]) b = j;
    if (b >= 0) hit.add(b); i = j + 1;
  }
  return cs.map((c, i) => {
    if (!heb(c)) return c === "'" || c === '"' ? '' : c;
    let k = m.consonant_vocab[best(row(C, i), m.letter_consonant_constraints[c])] || '', v = m.vowel_vocab[best(row(V, i))] || '';
    if (cs[i + 1] === "'" && m.geresh_map[c]) k = m.geresh_map[c];
    if (k === '∅') k = ''; if (v === '∅') v = '';
    const st = hit.has(i) ? 'ˈ' : '';
    return c === 'ח' && v === 'a' && !heb(cs[i + 1] || '') ? st + 'aχ' : k + st + v;
  }).join('').replace(/g/g, 'ɡ');
}

/* long texts go sentence by sentence, so the first one is heard quickly */
const cut = ipa => (ipa.length < 90 ? [ipa] : ipa.split(/(?<=[.!?]) /).flatMap(p => (p.length < 160 ? [p] : p.split(/(?<=,) /))));
let stop = 0;
self.onmessage = async ({ data: { id, text, len = 1, tone = 1, pitch = 1, ask, hush } }) => {
  if (hush) { stop = hush; return; }
  try {
    const s = await voice, ipa = await phonemes(text, plain);
    if (ask) return postMessage({ id, ipa, done: true });
    for (const part of ipa ? cut(ipa) : []) {
      if (id <= stop) break;
      const a = [1, 0]; for (const c of /[.,!?]$/.test(part) ? part : part + '.') if (ids[c]) a.push(ids[c][0], 0); a.push(2);
      const r = await s.run({ input: t64(a, [1, a.length]), input_lengths: t64([a.length], [1]), scales: new ort.Tensor('float32', [0.5, len * tone, 0.6], [3]), sid: t64([0], [1]) });
      const raw = Float32Array.from(r[s.outputNames[0]].data), pcm = pitch < 1 ? lower(raw, 22050, pitch) : raw; postMessage({ id, pcm }, [pcm.buffer]);
      await new Promise(f => setTimeout(f)); // lets a "hush" in
    }
    postMessage({ id, done: true });
  } catch (e) { postMessage({ id, done: true, error: String(e && e.message || e) }); }
};
