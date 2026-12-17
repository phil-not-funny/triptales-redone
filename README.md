# Triptales Redone

## Description

Welcome to **TripTales**! Our social media app allows you to capture your most beautiful vacation moments. Post pictures or videos from your travels, save them, and sort them easily by trip and tag. Share your experiences with others and get inspired by their adventures!

The project is built with **Next.js** for the frontend and **C#** for the backend.

This Project predates the major ai coding agents, so enjoy the hand-crafted code.

---

## Languages

The UI is available in English, German, Dutch and Hungarian. The texts live in `frontend/messages/<language>.json`, `en.json` is the source.

- **New or changed text in a feature:** only edit `en.json`. Missing translations are shown in English, nothing breaks.
- **What is open:** every PR touching the texts gets a comment (workflow `Translations`) with a table per language: missing keys and keys whose English text changed. Locally: `node scripts/i18n/check.mjs` in `frontend/`.
- **Translating and reviewing:** start the translation tool in `frontend/` (no `npm install` needed):

  ```
  npm run translate
  ```

  It opens a page on [http://localhost:3100](http://localhost:3100) to translate missing texts and confirm or fix translations whose English text changed. Commit the changed files and open a PR.

Full guide for developers and translators: [docs/LANGUAGES.md](./docs/LANGUAGES.md).

---

## Setup

How much are you expecting to see here.

Make sure to use `node ~24.10.0`, it should be enforced by npm.

If you don't have that version, you can install it via [nvm](https://github.com/nvm-sh/nvm) (my personal favorite).

```
nvm install 24
nvm use 24
```

Now, with the correct node version:

```
cd ./frontend
npm ci
```

**Changes to _package-lock.json_ and _package.json_ may only be done with a PR!**
(Which you should do with every change btw)

## Starting the Application

### Frontend

To start the frontend, run the following command in the terminal:

```
cd ./frontend
npm run dev
```

The frontend will be available by default at [http://localhost:3000](http://localhost:3000).

### Backend

To start the backend server, use the provided script (on Windows in Git Bash):

```
cd ./backend
sh startDevServer.sh
```

The backend will be available by default at [http://localhost:5001](http://localhost:5001).

To use swagger, go to [http://localhost:5001/swagger/index.html](http://localhost:5001/swagger/index.html).

#### Database

Development uses SQLite, nothing to set up. The database is deleted and reseeded on every start (`Database:ResetOnStart` in `appsettings.Development.json`).

Deployments (`docker-compose.yml`) use Postgres and keep their data. SQLite ignores text lengths and hides missing sorting, so try database changes on Postgres too (needs Docker, in Git Bash):

```
cd ./backend
docker compose up -d --wait db
TEST_POSTGRES="Host=127.0.0.1;Username=triptales;Password=triptales" dotnet test
ConnectionStrings__Postgres="Host=127.0.0.1;Database=triptales_dev;Username=triptales;Password=triptales" sh startDevServer.sh
```

Use `127.0.0.1`, on Windows `localhost` tries IPv6 first and every connection takes seconds.

There are no migrations yet: the tables are only created in an empty database. After changing the model, a deployed database has to be recreated (`docker compose down -v`, deletes all data and uploaded files).

---

## Technologies

- **Frontend**: Next.js / TailwindCSS / shadcn
- **Backend**: C#

## Troubleshooting

### (Frontend) Styles not loading

This bug might occur whenever tailwind or a CSS package is updated.
Sometimes tailwind gets confused. (everyone can make mistakes, right?)

To fix:

- delete the `node_modules` folder
- run `npm ci`

This should fix it.
