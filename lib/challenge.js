const fs = require('fs');
const path = require('path');
const { randomInt } = require('crypto');

const dir = path.join(__dirname, '..', 'corpus');
const sets = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
  .map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
if (!sets.length) throw new Error('No challenge sets in corpus/');

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Picks a set, assigns fresh names to its placeholders and reorders paragraphs.
function buildChallenge() {
  const set = sets[randomInt(sets.length)];
  const names = {};
  for (const [key, pool] of Object.entries(set.pools || {})) {
    shuffle(pool).forEach((v, i) => { names[`{${key}${i + 1}}`] = v; });
  }
  const fill = s => s.replace(/\{[A-Z]+\d+\}/g, m => names[m] ?? m);
  return set.parts.map(p => ({
    narrative: fill([p.intro, ...shuffle(p.body)].filter(Boolean).join('\n\n')),
    question: fill(p.question),
    answer: fill(p.answer)
  }));
}

const normalize = s => String(s).normalize('NFKC').toLowerCase().replace(/[\s\-_.]/g, '');

module.exports = { buildChallenge, normalize };
