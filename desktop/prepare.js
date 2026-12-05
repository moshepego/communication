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
  ['Rubik', '@fontsource-variable/rubik', 'rubik', 'wght-normal', '300 900'],
  ['Noto Sans Hebrew', '@fontsource-variable/noto-sans-hebrew', 'noto-sans-hebrew', 'wght-normal', '100 900'],
  ['Noto Serif Hebrew', '@fontsource-variable/noto-serif-hebrew', 'noto-serif-hebrew', 'wght-normal', '100 900'],
  ['Assistant', '@fontsource-variable/assistant', 'assistant', 'wght-normal', '200 800'],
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
console.log('ready: fonts and AI library inside the program');
