// Checks the sentence list in js/keys.js and shows how many sentences each preset gets.
// Run by hand after editing SENTENCES: node server/check-sentences.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = { TD: { store: { get: (k, d) => d } }, navigator: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../js/keys.js', import.meta.url), 'utf8'), ctx);
const { SENTENCES, PRESETS, WORDS, build } = ctx.TD.Keys;

// Inflected forms and small words that are fine but not in the word list.
const EXTRA = new Set(`gekocht holt schläft scheint spielen backt liest singt sucht steht läuft frisst schwimmt liegt regnet fällt
fahren fliegt steigt trinke ist hüpft ins mag klettert lacht baut trägt reitet besen hat gibt es riesig schöner wird sterne leuchten gehe
lass sitzt still danke für bist singen spiele tickt offen putze mir zähne hält fallen blätter deine guter tippen ganz weg macht krumm einen den dem über ich male`.split(/\s+/));
const known = new Set(WORDS.map(w => w.toLowerCase()));

let bad = 0;
for (const [lang, list] of Object.entries(SENTENCES)) {
  const seen = new Set();
  for (const t of list) {
    const why = [];
    if (t.length < 14 || t.length > 40) why.push(`length ${t.length}`);
    if (t !== t.trim() || / {2}/.test(t)) why.push('spaces');
    if (!/^[\p{L} .,!?]+$/u.test(t)) why.push('characters');
    if (seen.has(t)) why.push('duplicate');
    seen.add(t);
    const unknown = t.toLowerCase().replace(/[.,!?]/g, '').split(' ').filter(w => !known.has(w) && !EXTRA.has(w));
    if (unknown.length) why.push('unknown words: ' + unknown.join(', '));
    if (why.length) { bad++; console.log(`✗ [${lang}] ${t}  (${why.join('; ')})`); }
  }
  console.log(`${lang}: ${list.length} sentences`);
}
console.log('\nSentences per preset (fewer than 3 = no sentence challenge):');
for (const p of PRESETS) console.log(`  ${p.name.padEnd(16)} ${build(p).sentences.length}`);
process.exit(bad ? 1 : 0);
