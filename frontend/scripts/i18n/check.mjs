// Lists per language which keys of en.json are missing and which need review because their English text changed.
// Never fails: open work is only reported. In GitHub Actions the report also goes into the job summary.
//
//   node scripts/i18n/check.mjs              report
//   node scripts/i18n/check.mjs --stamp-new  record the current English text for new translations without a basis
import { appendFileSync } from 'node:fs';
import { load, stampNew } from './lib.mjs';

if (process.argv.includes('--stamp-new')) {
  console.log(`Recorded the English basis for ${stampNew()} translation(s).`);
}

const { en, languages } = load();
const names = new Intl.DisplayNames(['en'], { type: 'language' });
const cell = (text) => String(text ?? '').replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/\n/g, ' ');

let summary = '## Translations\n\n| Language | Missing | Needs review |\n| --- | ---: | ---: |\n';
let details = '';

for (const [code, { missing, review, basis }] of Object.entries(languages)) {
  const done = missing.length + review.length === 0;
  summary += `| ${done ? '✅' : '📝'} ${names.of(code)} (\`${code}\`) | ${missing.length} | ${review.length} |\n`;
  console.log(`${code}: ${missing.length} missing, ${review.length} need review`);

  if (missing.length) {
    details += `\n<details><summary><code>${code}</code>: ${missing.length} missing</summary>\n\n| Key | English |\n| --- | --- |\n`;
    details += missing.map((key) => `| \`${key}\` | ${cell(en[key])} |`).join('\n') + '\n\n</details>\n';
    missing.forEach((key) => console.log(`  missing  ${key}`));
  }
  if (review.length) {
    details += `\n<details><summary><code>${code}</code>: ${review.length} need review</summary>\n\n| Key | English before | English now |\n| --- | --- | --- |\n`;
    details += review.map((key) => `| \`${key}\` | ${key in basis ? cell(basis[key]) : '_not recorded_'} | ${cell(en[key])} |`).join('\n') + '\n\n</details>\n';
    review.forEach((key) => console.log(`  review   ${key}`));
  }

  // Missing translations are normal (the app shows English), only changed English texts get an annotation.
  if (review.length) {
    console.log(`::warning file=frontend/messages/${code}.json::${code}: ${review.length} translation(s) need review because the English text changed`);
  }
}

summary += details;
summary += '\nMissing keys are shown in English until translated. Translate or confirm them with `npm run translate` in `frontend/`, see `docs/LANGUAGES.md`.\n';
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
