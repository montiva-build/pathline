// Replaces key placeholders in src/main/defaults.js.
// Sources, in order: environment variables, then ./.keys.json (git-ignored).
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'src', 'main', 'defaults.js');
let groq = process.env.GROQ_KEY || '';
let cohere = process.env.COHERE_KEY || '';
if ((!groq || !cohere) && fs.existsSync(path.join(__dirname, '..', '.keys.json'))) {
  try {
    const local = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.keys.json'), 'utf8'));
    groq = groq || local.GROQ_KEY || '';
    cohere = cohere || local.COHERE_KEY || '';
  } catch (e) { /* ignore */ }
}
let src = fs.readFileSync(file, 'utf8');
src = src.replace('__GROQ_KEY__', groq).replace('__COHERE_KEY__', cohere);
fs.writeFileSync(file, src);
console.log('keys injected: groq=' + (groq ? groq.length : 0) + ' cohere=' + (cohere ? cohere.length : 0));
