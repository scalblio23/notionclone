# 📝 Notion Clone

A simple, self-hosted note-taking app inspired by Notion. Built with Node.js, Express, and SQLite — no frameworks, no build step.

## Features

- 📄 Create, edit, delete pages
- 🎨 Rich-text editor (headings, lists, quotes, code blocks, links, bold/italic/underline)
- 🖼 Custom emoji icons per page
- 💾 Auto-save (500ms debounce)
- 📱 Mobile-responsive
- 🗄 SQLite storage (persists on Railway volume)

## Local development

```bash
npm install
npm start
```

Open http://localhost:3000

## Deploying to Railway

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/notion-clone.git
git push -u origin main
```

### 2. Deploy on Railway

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**
2. Select your `notion-clone` repo
3. Railway auto-detects Node.js and deploys

### 3. Add a persistent volume (important!)

Without a volume, your SQLite database resets on every deploy.

1. In your Railway project, go to your service → **Settings** → **Volumes**
2. Click **+ New Volume**
3. Set the **Mount path** to `/data`
4. Save — the app will automatically use `/data/notion.db` when the volume is mounted

### 4. Generate a public domain

In Railway: **Settings** → **Networking** → **Generate Domain**

Your app is live!

## Tech stack

- **Backend**: Node.js + Express
- **Database**: SQLite (via `better-sqlite3`)
- **Frontend**: Vanilla HTML/CSS/JS (no React, no bundler)
- **Editor**: `contenteditable` + `document.execCommand`

## Project structure

```
notion-clone/
├── server.js           # Express API
├── package.json
├── railway.json        # Railway deploy config
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── README.md
```

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/pages` | List all pages |
| GET | `/api/pages/:id` | Get one page with content |
| POST | `/api/pages` | Create page |
| PATCH | `/api/pages/:id` | Update page |
| DELETE | `/api/pages/:id` | Delete page |
| GET | `/health` | Health check |
