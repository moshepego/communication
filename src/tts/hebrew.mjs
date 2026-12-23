// Written Hebrew with vowel marks -> the sounds the built-in voice reads (IPA, stress mark before the stressed vowel).
// Own rules: which shva is heard, short kamatz, silent letters, and above all where the stress falls.
const M = '\u05b0-\u05bd\u05bf\u05c1\u05c2\u05c7', SHVA = '\u05b0', HS = '\u05b1', HP = '\u05b2', HK = '\u05b3', HIRIK = '\u05b4', TSERE = '\u05b5', SEGOL = '\u05b6',
  PATAH = '\u05b7', KAMATZ = '\u05b8', HOLAM = '\u05b9', HOLAM2 = '\u05ba', KUBUTS = '\u05bb', DAGESH = '\u05bc', SIN = '\u05c2', KK = '\u05c7';
const VOWEL = { [HS]: 'e', [HP]: 'a', [HK]: 'o', [HIRIK]: 'i', [TSERE]: 'e', [SEGOL]: 'e', [PATAH]: 'a', [KAMATZ]: 'a', [HOLAM]: 'o', [HOLAM2]: 'o', [KUBUTS]: 'u', [KK]: 'o' };
const CONS = { א: 'ʔ', ב: 'v', ג: 'ɡ', ד: 'd', ה: 'h', ו: 'v', ז: 'z', ח: 'χ', ט: 't', י: 'j', כ: 'χ', ך: 'χ', ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', ע: 'ʔ', פ: 'f', ף: 'f', צ: 'ts', ץ: 'ts', ק: 'k', ר: 'ʁ', ש: 'ʃ', ת: 't' };
const HARD = { ב: 'b', כ: 'k', ך: 'k', פ: 'p', ף: 'p' }, GERESH = { ג: 'dʒ', ז: 'ʒ', צ: 'tʃ', ץ: 'tʃ' };
export const bare = w => w.normalize('NFD').replace(/[^א-ת'"]/g, '');
export const voweled = w => /[\u05b0-\u05bb\u05c7]|ו\u05bc/.test(w.normalize('NFD'));

/* words whose stress the rules cannot know, by sound: how many vowels from the end (0 = the last one) */
const STRESS = {};
const STRESS_LIST = [
  [0, 'אַחַת אַחַר בָּנוּ קָנוּ פָּנוּ נָתְנוּ יָשְׁנוּ מֵעַל'],
  [1, 'אִמָּא אַבָּא סַבָּא סָבְתָא לַיְלָה לָמָּה כַּמָּה הִנֵּה אֵלֶּה אֵלּוּ אֵיפֹה אֵיזֶה אֵיזוֹ כָּאֵלֶּה כָּכָה הַבַּיְתָה בַּיְתָה לְמַעְלָה לְמַטָּה קָדִימָה אֲחוֹרָה הַחוּצָה פְּנִימָה הַצִּדָּה שְׂמֹאלָה יָמִינָה אַרְצָה הֵמָּה ' +
    'בָּנָנָה פִּיצָה גְּלִידָה אַמְבַּטְיָה טֶלֶוִיזְיָה פִיגָ\'מָה פִּיגָ\'מָה גִ\'ירָפָה גִּ\'ירָפָה לִימוֹנָדָה אוֹטוֹ רַדְיוֹ שׁוֹקוֹ טְרַקְטוֹר פַּסְטָה קוֹלָה גִּיטָרָה הִיסְטוֹרְיָה סֶנְדְּוִיץ\' אֶגוֹ אֶמְצַע מִיהוּ מַהוּ אֶרֶץ הָאָרֶץ בָּאָרֶץ לָאָרֶץ ' +
    'בָּאָה בָּאוּ קָמָה קָמוּ שָׁרָה שָׁרוּ זָזָה זָזוּ נָחָה נָחוּ טָסָה טָסוּ גָּרָה גָּרוּ בּוֹאִי קוּמִי דֻּבִּי עָפָה עָפוּ שָׂמָה שָׂמוּ רָצָה סָבָא חַנָּה יוֹסִי גַּבִּי יוֹנִי דָּנִי מֵנִי'],
  [2, 'מוּזִיקָה אוֹטוֹבּוּס טֶלֶפוֹן מִישֶׁהוּ מִישֶׁהִי מַשֶּׁהוּ']
];
const NOT_PREFIX = /^(כלב|כתב|כתו|כתי|כבי|כבר|כמו|כפי|כפת|כפר|כפפ|כנפ|כני|כלי|כלו|כרו|כרי|ברכ|ברי|ברו|ברז|ברא|בגד|בלי|בלו|בני|בכו|בדי|בחי|בצל|בקי)/;
/* kamatz that sounds "o" */
const SHORT = [/^כל$/, /^חכמ/, /^תכני/, /^אזנ/, /^קרבנ/, /^אמנ[וי]/, /^קדש/, /^חפש/, /^עצמ/, /^גבה[וה]/, /^רחב/, /^שרש/, /^ארכ/, /^קפס/, /^עפר[וי]נ/, /^מחרת/];

function letters(word) {
  const out = [];
  for (const m of word.matchAll(new RegExp(`([א-ת])([${M}]*)('?)([${M}]*)`, 'g'))) out.push({ c: m[1], m: m[2] + m[4], g: !!m[3] });
  return out;
}
const has = (l, x) => !!l && l.m.includes(x);
const vowelOf = l => { for (const k of l.m) if (VOWEL[k]) return k; return ''; };

/* one word with vowel marks -> [{on, v, mark}] pieces: consonants and vowels in order */
function sounds(L) {
  const out = [], n = L.length, B = L.map(l => l.c).join('');
  const prefix = /^(ו?כ?ש?[הבל]?)/.exec(B)[1].length;
  const stem = [B, ...(prefix ? [B.slice(prefix), B.slice(1)] : [])];
  const put = (on, v = '', mark = '') => out.push({ on, v, mark });
  for (let i = 0; i < n; i++) {
    const l = L[i], p = L[i - 1], x = L[i + 1], last = i === n - 1, k = vowelOf(l), pv = p ? vowelOf(p) : '';
    if (l.c === 'ו' && !l.g) {
      const lone = !p || (!pv && !has(p, SHVA) && !(p.c === 'ו' && has(p, DAGESH)));
      if (has(l, HOLAM) || has(l, HOLAM2)) { put(lone && p ? '' : 'v', 'o', 'V'); continue; }
      if (has(l, DAGESH) && !k && !has(l, SHVA) && (lone || has(p, SHVA))) { put(p && has(p, SHVA) ? 'v' : '', 'u', 'V'); continue; }
      if (!k && !has(l, SHVA) && !has(l, DAGESH)) { if (pv === HOLAM) continue; if (x && x.c === 'ו') continue; put('v'); continue; }
    }
    if (l.c === 'י' && !k && !has(l, SHVA) && !has(l, DAGESH) && p) {
      if (pv === HIRIK) continue;
      if (x && (pv === TSERE || pv === SEGOL) && p.c !== 'א') continue;
      if (x && x.c === 'ו' && !vowelOf(x) && i === n - 2) continue; // -av: his
    }
    if (l.c === 'א' && !k && p && !(x && x.c === 'ו' && /[\u05b9\u05ba\u05bc]/.test(x.m))) continue;
    if (l.c === 'ה' && !k && last && p) continue;
    if (last && k === PATAH && /[חהע]/.test(l.c) && p && !has(p, SHVA) && (pv || /[וי]/.test(p.c)) && pv !== PATAH && pv !== KAMATZ) {
      put('', 'a', 'glide'); put(l.c === 'ח' ? 'χ' : ''); continue; // the "a" that slips in before a final guttural
    }
    let on = l.g && GERESH[l.c] ? GERESH[l.c] : has(l, DAGESH) && HARD[l.c] ? HARD[l.c] : l.c === 'ש' && has(l, SIN) ? 's' : CONS[l.c];
    if (last && !k && /[אעה]/.test(l.c)) on = '';
    let v = k ? VOWEL[k] : '';
    if (k === KAMATZ && ((x && has(x, HK)) || (i <= prefix && x && (has(x, SHVA) || last || !vowelOf(x) || /^אמנ/.test(B.slice(i))) && stem.some((s, j) => SHORT.some(r => r.test(s)) && [0, prefix, 1][j] === i)))) v = 'o';
    if (has(l, SHVA) && !k && !last) {
      const nx = CONS[x.c], first = !p, afterPrefix = i === 1 && (/[ושהמלבכ]/.test(p.c) && has(l, DAGESH) || (p.c === 'ה' && l.c === 'י' && has(p, PATAH)) || (p.c === 'ו' && has(p, DAGESH)) || (p.c === 'ש' && has(p, SEGOL)));
      if (first && (/[למנריו]/.test(l.c) || /[אעה]/.test(x.c) || nx === on || (/[בכ]/.test(l.c) && !NOT_PREFIX.test(B)))) v = 'e';
      else if (afterPrefix && (/[למנרי]/.test(l.c) || /[אעה]/.test(x.c) || (/[בכל]/.test(l.c) && p.c === 'ו'))) v = 'e';
      else if (p && has(p, SHVA) && i > 1) v = 'e';
      else if (p && x.c === l.c) v = 'e';
      if (v) { put(on, 'e', 'shva'); continue; }
    }
    put(on, v, k);
  }
  return out;
}

/* which vowel is stressed */
function stress(L, P) {
  const V = P.map((x, i) => (x.v ? i : -1)).filter(i => i >= 0 && P[i].mark !== 'glide'), n = V.length;
  if (n < 2) return V[0];
  const B = L.map(l => l.c).join(''), end = V[n - 1], pen = V[n - 2], N = L.length, at = k => V[Math.max(0, n - 1 - k)];
  const plain = i => P.slice(i).map(x => x.on + x.v).join('');
  for (let i = 0; i < 3 && i < n; i++) {
    if (i && !/^(ו|כש|ש|ה|ב|ל|כ|מ|וה|וש|שה|וב|ול)$/.test(B.slice(0, i))) break;
    if (STRESS[plain(i)] != null && !/אות[וי]$/.test(B)) return at(STRESS[plain(i)]);
  }
  const fin = P[end].mark, pre = P[pen].mark, Z = L[N - 1], Y = L[N - 2], X = L[N - 3], shut = P.slice(end + 1).some(x => x.on) || Z.c === 'א';
  if (pre === 'shva' || pre === HS || pre === HP || pre === HK) return end;
  const e = [SEGOL, TSERE, HOLAM].includes(pre) || (pre === 'V' && P[pen].v === 'o'), near = end - pen === 1, open = !vowelOf(Z) && !has(Z, SHVA);
  if (shut && near && fin === SEGOL && e && !(/[כה]/.test(Y.c) && /[םן]/.test(Z.c))) return pen;                      // yéled, séfer, bóker, rakévet
  if (shut && near && fin === PATAH && /[חעה]/.test(Y.c) && (pre === PATAH || e) && !(n === 2 && N === 3 && B[0] === 'ה')) return pen; // ná'ar, tabá'at
  if (near && fin === PATAH && e && /[חע]/.test(Z.c) && open) return pen;                                               // kérach, shéva
  if (shut && fin === HIRIK && P[end].on === 'j' && !L.some(l => l.c === 'י' && has(l, DAGESH)) && (pre === PATAH || pre === KAMATZ)) return pen;                      // báyit, yadáyim
  const shutY = Y && (has(Y, SHVA) || (Y.c === 'י' && !vowelOf(Y) && X && has(X, HIRIK)) || (Y.c === 'א' && !vowelOf(Y) && X && has(X, KAMATZ)));
  const shutX = X && (has(X, SHVA) || (X.c === 'י' && !vowelOf(X) && has(L[N - 4], HIRIK)) || (X.c === 'א' && !vowelOf(X) && has(L[N - 4], KAMATZ)));
  if (/נו$/.test(B) && has(Z, DAGESH) && !(X && has(X, SHVA) && has(Y, DAGESH))) return pen;                            // shelánu, haláchnu
  if (/תי$/.test(B) && shutX) return pen;                                                                               // haláchti, ra'íti
  if (Z.c === 'ת' && has(Z, KAMATZ) && shutY) return pen;                                                               // haláchta
  if ((pre === SEGOL && (/יך$/.test(B) || (/נ[היו]$/.test(B) && has(Y, DAGESH)))) || (pre === TSERE && N > 4 && /(הו|ני)$/.test(B) && fin !== KAMATZ)) return pen; // elécha, miménu
  if (/ינה$/.test(B) && pre === SEGOL) return pen;                                                                      // tihyéna
  /* a long i, o or u before a bare ending: hitchílu, bó'u, tagídi, hofí'a */
  const body = L.slice(0, Z.c === 'ו' || Z.c === 'י' ? N - 2 : N - 1), bz = body[body.length - 1], by = body[body.length - 2];
  const long = !!bz && ((bz.c === 'י' && !vowelOf(bz) && by && has(by, HIRIK)) || (bz.c === 'ו' && (pre === 'V')));
  if (Z.c === 'ו' && has(Z, DAGESH) && long) return pen;
  if (/^ו?ת.*י$/.test(B) && fin === HIRIK && long && N > 4) return pen;
  const h = L[/^[וש]ה/.test(B) ? 1 : 0];
  if (h.c === 'ה' && (has(h, HIRIK) || has(h, TSERE) || L[L.indexOf(h) + 1].c === 'ו') && Z.c === 'ה' && fin === KAMATZ && pre === HIRIK && L[N - 3].c === 'י') return pen;
  return end;
}
for (const [k, list] of STRESS_LIST) for (const w of list.normalize('NFD').split(' ')) STRESS[sounds(letters(w)).map(x => x.on + x.v).join('')] = k;

const HOLY = 'ʔadonˈaj';
export function word(w) {
  const L = letters(w); if (!L.length) return '';
  const B = L.map(l => l.c).join('');
  if (/^(ו|ש|ב|ל|כ|מ|ה)?יהוה$/.test(B)) { const p = B.length > 4 ? sounds(L.slice(0, 1)).map(x => x.on + x.v).join('') : ''; return /a$/.test(p) ? p + 'donˈaj' : p + HOLY; }
  if (L.length === 1 && has(L[0], SHVA)) L[0].m = L[0].m.replace(SHVA, SEGOL); // a single letter in a drill
  const P = sounds(L), s = stress(L, P);
  let t = P.map((x, i) => x.on + (i === s ? 'ˈ' : '') + x.v).join('');
  return t.replace(/ʔ$/, '').replace(/ij$/, 'i').replace(/i(ˈ?)ji/g, 'i$1i').replace(/(.)\1(?=[aeiouˈ])/g, (m, c) => (/[aeiouˈ]/.test(c) ? m : c));
}

const ONES = ['אֶפֶס', 'אַחַת', 'שְׁתַּיִם', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ', 'שֶׁבַע', 'שְׁמוֹנֶה', 'תֵּשַׁע', 'עֶשֶׂר'], TENS = ['', '', 'עֶשְׂרִים', 'שְׁלוֹשִׁים', 'אַרְבָּעִים', 'חֲמִישִׁים', 'שִׁשִּׁים', 'שִׁבְעִים', 'שְׁמוֹנִים', 'תִּשְׁעִים'];
export function number(n) {
  n = Number(n); if (n <= 10) return ONES[n];
  if (n < 20) return (n === 12 ? 'שְׁתֵּים' : ONES[n - 10]) + ' עֶשְׂרֵה';
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' וְ' + ONES[n % 10] : '');
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return (h === 1 ? 'מֵאָה' : h === 2 ? 'מָאתַיִם' : ONES[h] + ' מֵאוֹת') + (r ? ' ' + (r <= 20 || r % 10 === 0 ? 'וְ' : '') + number(r) : ''); }
  if (n === 1000) return 'אֶלֶף';
  return String(n).split('').map(d => ONES[d]).join(' ');
}

/* a whole text, word by word. Words without vowel marks go to plain(text) (a small model, see worker.mjs),
   which gets the whole text for context and returns its sounds, space for space. */
export async function phonemes(text, plain) {
  const clean = text.normalize('NFD').replace(/[\u0591-\u05af\u05bd\u05c0\u05c3-\u05c6]/g, m => (m === '\u05c3' ? '.' : m === '\u05be' ? ' ' : '')).replace(/[׳’`´]/g, "'").replace(/[״“”„]/g, '"')
    .replace(new RegExp(`(^|[^א-ת${M}'])ה'(?![א-ת${M}])`, 'g'), '$1הַשֵּׁם').replace(/\d+/g, d => ' ' + number(d) + ' ').normalize('NFD')
    .replace(/\u2026|\.{2,}|[:;]/g, ', ').replace(new RegExp(`[^א-ת${M}'".,!? ]`, 'g'), ' ').replace(/\s+([.,!?])/g, '$1').replace(/([.,!?])[.,!?]+/g, '$1').replace(/^[.,!? ]+|\s+$/g, '').replace(/\s+/g, ' ');
  const words = clean.split(' ').filter(Boolean), dark = w => !voweled(w) && bare(w).replace(/['"]/g, '').length > 1;
  const model = plain && words.some(dark) ? (await plain(words.map(w => w.replace(new RegExp(`[${M}]`, 'g'), '')).join(' '))).split(' ') : [];
  return words.map((w, i) => {
    const end = (/[.,!?]$/.exec(w) || [''])[0];
    return (dark(w) && model[i] ? model[i].replace(/[^a-zɡχʁʃʒʔˈ]/g, '') : word(w.replace(/^'|'(?=[.,!?]*$)(?<![גזצץ]')/g, ''))) + end;
  }).join(' ').replace(/\s+/g, ' ').trim();
}
