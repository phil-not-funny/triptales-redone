# Languages

TripTales is available in these languages:

| Language  | File                        |
| --------- | --------------------------- |
| English   | `frontend/messages/en.json` |
| German    | `frontend/messages/de.json` |
| Dutch     | `frontend/messages/nl.json` |
| Hungarian | `frontend/messages/hu.json` |

`en.json` is the source. Every other language may be incomplete: a key it does not have yet is shown in English (`frontend/i18n/request.ts`). Nothing breaks when a translation is missing, it just shows up as open work.

## In short

| You want to …                 | Do this                                                                  |
| ----------------------------- | ------------------------------------------------------------------------ |
| add a new text in a feature   | Add the key to `en.json` only.                                           |
| change an English text        | Change it in `en.json` only. The other languages get marked for review.  |
| see what is open              | The `Translations` comment on your PR, or `node scripts/i18n/check.mjs`. |
| translate or review           | `npm run translate` in `frontend/`.                                      |
| translate by hand in the JSON | Afterwards run `node scripts/i18n/check.mjs --stamp-new` in `frontend/`. |

## For developers

1. Use the new key in the code, e.g. `t('legend')` in the `Map` namespace.
2. Add it to `frontend/messages/en.json`. Leave the other language files alone: no placeholders, no copies of the English text.
3. Open your PR. The `Translations` workflow comments a table that lists the key as missing for every other language. It never fails because of open translations.

If you change the English text of an existing key, its translations are marked as "needs review" in every language. You don't have to do anything about it, a translator confirms or fixes them later.

You speak a language and want to translate your new key right away? Use the translation tool (below) before opening the PR. If you edit the JSON file by hand instead, run `node scripts/i18n/check.mjs --stamp-new` afterwards, see [How it works](#how-it-works).

## For translators

You need the repository and Node 22 or newer, nothing else: no `npm install`, no backend.

1. Get the latest `main` and create a branch.
2. Start the tool in `frontend/`:

   ```
   npm run translate
   ```

   (same as `node scripts/i18n/translate.mjs`)

   It opens http://localhost:3100 in your browser (if not, open it yourself). Stop it with Ctrl+C in the terminal.

3. Pick your language at the top. The list shows what is to do:
   - **missing** (red): not translated yet. Type the translation and click **Save** (or press Ctrl+Enter).
   - **English changed** (orange): the English text changed since this was translated. You see the old English text crossed out, the new one and the current translation.
     - Still correct? Click **Still fits**.
     - Not correct anymore? Change the translation and click **Save**.
   - **Not confirmed yet** (orange): the translation was added by hand and never confirmed. Check it like an English change.
4. Use the filters (**Missing**, **Needs review**, **All**) and the search to find a text. **All** also lets you improve any existing translation.
5. Commit the files the page names at the top (your language file and `frontend/scripts/i18n/basis.json`) and open a pull request.

Tips:

- Keep placeholders like `{count}` or `{day}` exactly as they are, translate only the words around them.
- Plural rules like `{count, plural, one {# day} other {# days}}`: keep the structure, translate only the words inside the inner braces (German: `one {# Tag} other {# Tage}`).
- Clearing a text field and saving removes the translation, the app then shows English again.

## How it works

`frontend/scripts/i18n/basis.json` stores, for every language and key, the English text the translation was made from:

```json
{ "de": { "Map.legend": "Places and routes by day" } }
```

- A key is **missing** when it is in `en.json` but not in the language file.
- A key **needs review** when the English text in `en.json` differs from the one in `basis.json`, or when `basis.json` has no entry for it yet.
- **Save** and **Still fits** in the tool write the current English text into `basis.json`. That clears the mark.
- `check.mjs --stamp-new` does the same for every translation without an entry, assuming it was written for the current English text. It never touches existing entries, so real English changes stay marked.

The `Translations` workflow runs `check.mjs` on every pull request that touches `frontend/messages/` or the scripts. It posts a comment on the PR (and updates it on every push) with a table per language: all missing keys with their English text and all keys to review with the old and the new English text. The same table is in the job summary. It creates no warnings and fails only if the scripts themselves break, e.g. on invalid JSON.

| File                                  | Purpose                                     |
| ------------------------------------- | ------------------------------------------- |
| `frontend/scripts/i18n/check.mjs`     | Report for the terminal and the PR workflow |
| `frontend/scripts/i18n/translate.mjs` | Local translation tool (server)             |
| `frontend/scripts/i18n/index.html`    | Page of the translation tool                |
| `frontend/scripts/i18n/lib.mjs`       | Shared logic, tested in `lib.test.mjs`      |
| `frontend/scripts/i18n/basis.json`    | English text each translation was made from |
| `.github/workflows/translations.yml`  | PR workflow                                 |

## Adding a language

1. Create `frontend/messages/<code>.json` containing `{}`, e.g. `fr.json`.
2. Add the language to `LANGUAGES` in `frontend/i18n/utils.ts`, so it shows up in the language switcher.
3. Translate it with the tool. Everything not translated yet is shown in English.
