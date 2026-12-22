// Adds a private challenge set to corpus/. Usage: ANTHROPIC_API_KEY=... npm run generate -- "cybersecurity"
const fs = require('fs');
const path = require('path');
const { normalize } = require('../lib/challenge');

const MODEL = process.env.MODEL || 'claude-sonnet-5-6';

async function ask(prompt) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'anthropic-version': '2023-06-01', 'x-api-key': process.env.ANTHROPIC_API_KEY },
    body: JSON.stringify({ model: MODEL, max_tokens: 8000, messages: [{ role: 'user', content: prompt }] })
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return (await r.json()).content.map(c => c.text || '').join('').trim();
}

(async () => {
  const domain = process.argv[2] || 'incident response';
  const text = await ask(`Write a three-part reading challenge about ${domain}. Part 2 must depend on part 1's answer and part 3 on part 2's, without restating them. Each part: an intro, 5 or more body paragraphs that still make sense in any order, about 200-300 words, five candidates described neutrally, at least one misleading early conclusion, one question with a single short answer. Do not mark the answer with obvious words. Return only JSON: {"parts":[{"intro":"","body":[""],"question":"","answer":""}]}`);
  const set = JSON.parse(text.replace(/^```(json)?|```$/g, ''));
  if (set.parts?.length !== 3) throw new Error('Expected 3 parts');

  // Cross-check: a fresh call must reach the same answers without seeing them.
  let context = '';
  for (const p of set.parts) {
    context += `\n\n${p.intro}\n${p.body.join('\n')}\nQuestion: ${p.question}`;
    const got = await ask(`${context}\n\nReply with only the short answer to the last question.`);
    if (normalize(got) !== normalize(p.answer)) throw new Error(`Rejected: got "${got}", expected "${p.answer}". Run again.`);
    context += `\nAnswer: ${got}`;
  }
  const file = path.join(__dirname, '..', 'corpus', `set-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify(set, null, 1));
  console.log('Saved', file);
})().catch(e => { console.error(e.message); process.exit(1); });
