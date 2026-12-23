// Puts inside the program what the page would otherwise load from the internet:
// the fonts, and the library the AI tools use with a personal key.
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const APP = path.join(__dirname, 'app');
const FONTS = path.join(APP, 'fonts');
const NM = path.join(__dirname, 'node_modules');
fs.rmSync(FONTS, { recursive: true, force: true });
fs.mkdirSync(FONTS, { recursive: true });

// family as the page names it, package folder, file name prefix, weights
const SETS = [
  ['Google Sans', '@fontsource-variable/google-sans', 'google-sans', 'wght-normal', '400 700'],
  ['Rubik', '@fontsource-variable/rubik', 'rubik', 'wght-normal', '300 900'],
  ['Noto Sans Hebrew', '@fontsource-variable/noto-sans-hebrew', 'noto-sans-hebrew', 'wght-normal', '100 900'],
  ['Noto Serif Hebrew', '@fontsource-variable/noto-serif-hebrew', 'noto-serif-hebrew', 'wght-normal', '100 900'],
  ['Alef', '@fontsource/alef', 'alef', '400-normal', '400'],
  ['Alef', '@fontsource/alef', 'alef', '700-normal', '700']
];
const RANGES = {
  hebrew: 'U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F',
  latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
};
let css = '';
for (const [family, pkg, prefix, kind, weight] of SETS) {
  for (const subset of ['hebrew', 'latin']) {
    const file = `${prefix}-${subset}-${kind}.woff2`;
    const src = path.join(NM, pkg, 'files', file);
    if (!fs.existsSync(src)) throw new Error('missing font file: ' + src);
    fs.copyFileSync(src, path.join(FONTS, file));
    css += `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url('${file}') format('woff2');unicode-range:${RANGES[subset]}}\n`;
  }
}
fs.writeFileSync(path.join(FONTS, 'fonts.css'), css);

esbuild.buildSync({
  entryPoints: [require.resolve('@anthropic-ai/sdk')], bundle: true, format: 'esm', platform: 'browser',
  minify: true, outfile: path.join(APP, 'sdk.mjs'), legalComments: 'none', logLevel: 'warning'
});
if (!fs.existsSync(path.join(APP, 'index.html'))) throw new Error('app/index.html is missing');

// The ear: Hebrew speech recognition that runs on the computer. The model files are fetched once, from a fixed
// revision, and checked against their SHA-256.
const ASR = path.join(APP, 'asr');
const MODEL = 'https://huggingface.co/itayinbar/Ozen-v1/resolve/82aae03decb5592029922ea15e19ed96d1e8ece3/';
const FILES = {
  'config.json': 'a3f96d173c407fa77cdf53387a85a298624187d42f0b555568441669b2727e07',
  'generation_config.json': '22cf01aa0a13c17e770900fa3d1b47a9b3792956d57b83699bf0296436eaa496',
  'preprocessor_config.json': '994838f1fa6462c8b9b3c90edada831f11f3dd8b4664634e18f4694d005c9dbf',
  'special_tokens_map.json': '82d96d7a9e6ced037f12394b7ea6a5b02e6ca87e0d11edaa8d60d9be857ce7db',
  'tokenizer.json': '050f0aff338e5779ebe80f25c760da76857e009dc17c2caef8424d613ee7dbfa',
  'tokenizer_config.json': '4243a2d70dea539f5d1c296409945fa421a4da19b69158becd9ab4b2eeaaaedf',
  'onnx/encoder_model_fp16.onnx': 'ec63a2dab9fe408baab3d7f16bf8316e7988c8982ba86f427354fb4a3b8b613b',
  'onnx/decoder_model_merged.onnx': 'e490fa4dd2f15b859ad5b7c94c3fdbe819262bebd18680a7742fed1ec863386b'
};
const sha = b => require('node:crypto').createHash('sha256').update(b).digest('hex');
async function get(from, to, want) {
  const name = path.basename(to);
  if (fs.existsSync(to) && sha(fs.readFileSync(to)) === want) return;
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(from);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (sha(b) !== want) throw new Error('the file does not match its checksum');
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, b);
      return;
    } catch (e) {
      if (i === 4) throw new Error(`could not get ${name}: ${e.message}`);
      await new Promise(done => setTimeout(done, i * 3000));
    }
  }
}
// The voice: a Hebrew narrator that runs on the computer (piper-he-noa), and a small model that knows how words
// without vowel marks are said (ReNikud). Both CC BY 4.0.
const TTS = path.join(APP, 'tts');
const VOICE = {
  'voice.onnx': ['https://huggingface.co/thewh1teagle/piper-he-noa/resolve/23f8e06909e9a1e562a50f99df63e3785451379a/he_IL-noa-medium.onnx', '83b18c0b8fad6ac00fcea5c5bdf3c1fdbec182f9eadad9f97bc423ab4e22be7d'],
  'plain.onnx': ['https://huggingface.co/renikud/renikud/resolve/a59c632c8cbac0f8c63f298cad77ef3a3a2547c9/model.onnx', '8b881a3a8f00283d86c6d1feea44d37e09c1ea6609a4de7d820d937e7f3dbbca']
};
const NESTED = path.join(NM, '@huggingface', 'transformers', 'node_modules');
const bundle = (from, dir) => {
  fs.mkdirSync(dir, { recursive: true });
  esbuild.buildSync({
    entryPoints: [path.join(__dirname, '..', 'src', from, 'worker.mjs')], bundle: true, format: 'esm', platform: 'browser', minify: true,
    conditions: ['onnxruntime-web-use-extern-wasm'], nodePaths: [NESTED, NM].filter(p => fs.existsSync(p)), outfile: path.join(dir, 'worker.mjs'), legalComments: 'none', logLevel: 'warning'
  });
};
(async () => {
  bundle('asr', ASR);
  bundle('tts', TTS);
  for (const f of ['voice.json', 'plain.json']) fs.copyFileSync(path.join(__dirname, '..', 'src', 'tts', f), path.join(TTS, f));
  const ort = [path.join(NM, '@huggingface', 'transformers', 'node_modules', 'onnxruntime-web', 'dist'), path.join(NM, 'onnxruntime-web', 'dist')].find(p => fs.existsSync(p));
  const used = new Set([ASR, TTS].map(d => fs.readFileSync(path.join(d, 'worker.mjs'), 'utf8')).join('').match(/ort-wasm-simd-threaded[a-z.]*\.(?:mjs|wasm)/g));
  if (!used.size) throw new Error('the speech engine files were not found');
  for (const f of [...used]) used.add(f.replace(/\.mjs$/, '.wasm'));
  for (const f of used) fs.copyFileSync(path.join(ort, f), path.join(ASR, f));
  for (const [name, want] of Object.entries(FILES)) await get(MODEL + name, path.join(ASR, 'model', name), want);
  for (const [name, [from, want]] of Object.entries(VOICE)) await get(from, path.join(TTS, name), want);
  console.log('ready: fonts, AI library, Hebrew speech recognition and a Hebrew voice inside the program (' + [...used].join(', ') + ')');
})().catch(e => { console.error(e); process.exit(1); });
