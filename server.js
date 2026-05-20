const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Railway persistent volume support - use /data if mounted, else local
const DATA_DIR = fs.existsSync('/data') ? '/data' : __dirname;
const DB_PATH = path.join(DATA_DIR, 'notion.db');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS pages (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT 'Untitled',
    content TEXT DEFAULT '',
    icon TEXT DEFAULT '📄',
    parent_id TEXT,
    position INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (parent_id) REFERENCES pages(id) ON DELETE CASCADE
  );
`);

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Helper: generate ID
const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

// GET all pages (flat list — frontend builds tree)
app.get('/api/pages', (req, res) => {
  const pages = db.prepare('SELECT id, title, icon, parent_id, position, updated_at FROM pages ORDER BY position ASC, created_at ASC').all();
  res.json(pages);
});

// GET single page with content
app.get('/api/pages/:id', (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id);
  if (!page) return res.status(404).json({ error: 'Page not found' });
  res.json(page);
});

// CREATE page
app.post('/api/pages', (req, res) => {
  const { title = 'Untitled', content = '', icon = '📄', parent_id = null } = req.body;
  const id = genId();
  const now = Date.now();
  const maxPos = db.prepare('SELECT COALESCE(MAX(position), 0) AS p FROM pages WHERE parent_id IS ?').get(parent_id);
  db.prepare(`
    INSERT INTO pages (id, title, content, icon, parent_id, position, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title, content, icon, parent_id, maxPos.p + 1, now, now);
  const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  res.json(page);
});

// UPDATE page
app.patch('/api/pages/:id', (req, res) => {
  const { title, content, icon } = req.body;
  const now = Date.now();
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Page not found' });

  db.prepare(`
    UPDATE pages SET
      title = COALESCE(?, title),
      content = COALESCE(?, content),
      icon = COALESCE(?, icon),
      updated_at = ?
    WHERE id = ?
  `).run(title, content, icon, now, req.params.id);

  const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id);
  res.json(page);
});

// DELETE page (cascades to children)
app.delete('/api/pages/:id', (req, res) => {
  db.prepare('DELETE FROM pages WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Health check for Railway
app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Notion clone running on port ${PORT}`);
  console.log(`Database: ${DB_PATH}`);
});
