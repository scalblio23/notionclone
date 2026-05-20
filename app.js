// === State ===
let pages = [];
let currentPageId = null;
let saveTimeout = null;

// === DOM ===
const $ = (id) => document.getElementById(id);
const pageList = $('pageList');
const emptyState = $('emptyState');
const pageView = $('pageView');
const titleInput = $('titleInput');
const contentEditor = $('contentEditor');
const iconBtn = $('iconBtn');
const deleteBtn = $('deleteBtn');
const savedStatus = $('savedStatus');
const newPageBtn = $('newPageBtn');
const iconPicker = $('iconPicker');

// === API ===
const api = {
  list: () => fetch('/api/pages').then(r => r.json()),
  get: (id) => fetch(`/api/pages/${id}`).then(r => r.json()),
  create: (data) => fetch('/api/pages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then(r => r.json()),
  update: (id, data) => fetch(`/api/pages/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then(r => r.json()),
  delete: (id) => fetch(`/api/pages/${id}`, { method: 'DELETE' }).then(r => r.json())
};

// === Render sidebar ===
async function loadPages() {
  pages = await api.list();
  renderSidebar();
}

function renderSidebar() {
  pageList.innerHTML = '';
  if (pages.length === 0) {
    pageList.innerHTML = '<div style="padding:10px;color:var(--text-tertiary);font-size:13px;">No pages yet</div>';
    return;
  }
  pages.forEach(p => {
    const item = document.createElement('div');
    item.className = 'page-item' + (p.id === currentPageId ? ' active' : '');
    item.innerHTML = `
      <span class="icon">${p.icon || '📄'}</span>
      <span class="title">${escapeHtml(p.title) || 'Untitled'}</span>
    `;
    item.onclick = () => openPage(p.id);
    pageList.appendChild(item);
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// === Open / display page ===
async function openPage(id) {
  const page = await api.get(id);
  currentPageId = id;
  titleInput.value = page.title === 'Untitled' ? '' : page.title;
  contentEditor.innerHTML = page.content || '';
  iconBtn.textContent = page.icon || '📄';
  emptyState.classList.add('hidden');
  pageView.classList.remove('hidden');
  savedStatus.textContent = 'Saved';
  renderSidebar();
}

function showEmptyState() {
  currentPageId = null;
  emptyState.classList.remove('hidden');
  pageView.classList.add('hidden');
  renderSidebar();
}

// === Save (debounced) ===
function scheduleSave() {
  if (!currentPageId) return;
  savedStatus.textContent = 'Saving...';
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    const title = titleInput.value.trim() || 'Untitled';
    const content = contentEditor.innerHTML;
    const icon = iconBtn.textContent;
    await api.update(currentPageId, { title, content, icon });
    // update local page entry without full reload
    const idx = pages.findIndex(p => p.id === currentPageId);
    if (idx >= 0) {
      pages[idx].title = title;
      pages[idx].icon = icon;
      renderSidebar();
    }
    savedStatus.textContent = 'Saved';
  }, 500);
}

// === Events ===
newPageBtn.onclick = async () => {
  const page = await api.create({ title: 'Untitled' });
  pages.push(page);
  openPage(page.id);
  setTimeout(() => titleInput.focus(), 50);
};

titleInput.addEventListener('input', scheduleSave);
contentEditor.addEventListener('input', scheduleSave);

// Toolbar
document.querySelectorAll('.editor-toolbar button[data-cmd]').forEach(btn => {
  btn.addEventListener('mousedown', e => e.preventDefault()); // keep selection
  btn.addEventListener('click', () => {
    const cmd = btn.dataset.cmd;
    const val = btn.dataset.val || null;
    document.execCommand(cmd, false, val);
    contentEditor.focus();
    scheduleSave();
  });
});

// Link button
$('linkBtn').addEventListener('mousedown', e => e.preventDefault());
$('linkBtn').addEventListener('click', () => {
  const url = prompt('Enter URL:');
  if (url) {
    document.execCommand('createLink', false, url);
    scheduleSave();
  }
  contentEditor.focus();
});

// Keyboard shortcuts (Ctrl+B / I / U handled natively by execCommand)
contentEditor.addEventListener('keydown', (e) => {
  // Tab inserts spaces inside code blocks
  if (e.key === 'Tab') {
    e.preventDefault();
    document.execCommand('insertText', false, '  ');
  }
});

// Delete page
deleteBtn.onclick = async () => {
  if (!currentPageId) return;
  if (!confirm('Delete this page? This cannot be undone.')) return;
  await api.delete(currentPageId);
  pages = pages.filter(p => p.id !== currentPageId);
  showEmptyState();
};

// === Icon picker ===
const ICONS = ['📄','📝','📚','📖','📓','📔','📒','📕','📗','📘','📙','📰','🗒','🗓','📅','📆','🗂','📁','📂','🗃','🗄','🎯','💡','✨','⭐','🌟','💫','🔥','💎','🎨','🎭','🎬','🎮','🕹','🎲','🧩','🏆','🥇','🎖','🏅','🚀','✈️','🚗','🏠','🏢','🏫','🌍','🌎','🌏','☀️','🌙','⛅','🌧','⚡','🌈','🐶','🐱','🦊','🦁','🐯','🐻','🐼','🐨','🍎','🍕','🍔','🍣','☕','🍵','🧠','❤️','💙','💚','💛','💜','🖤','✅','❌','⚠️','📌','📍','🔖'];

function buildIconPicker() {
  const grid = iconPicker.querySelector('.icon-grid');
  grid.innerHTML = '';
  ICONS.forEach(icon => {
    const b = document.createElement('button');
    b.textContent = icon;
    b.onclick = () => {
      iconBtn.textContent = icon;
      iconPicker.classList.add('hidden');
      scheduleSave();
    };
    grid.appendChild(b);
  });
}
buildIconPicker();

iconBtn.onclick = (e) => {
  e.stopPropagation();
  const rect = iconBtn.getBoundingClientRect();
  iconPicker.style.left = rect.left + 'px';
  iconPicker.style.top = (rect.bottom + 4) + 'px';
  iconPicker.classList.toggle('hidden');
};

document.addEventListener('click', (e) => {
  if (!iconPicker.contains(e.target) && e.target !== iconBtn) {
    iconPicker.classList.add('hidden');
  }
});

// === Init ===
loadPages().then(() => {
  if (pages.length > 0) {
    openPage(pages[0].id);
  }
});
