(function () {
  'use strict';

  const PATTERNS = [
    { id: 'simple',     name: 'Simple',        tpl: '{domain}@{mail}' },
    { id: 'random',     name: 'Random',        tpl: '{domain}_{rand}@{mail}' },
    { id: 'hashed',     name: 'Deterministic', tpl: '{domain}_{hash}@{mail}' },
    { id: 'dated',      name: 'Dated',         tpl: '{domain}.{YYYYMMDD}@{mail}' },
    { id: 'yearly',     name: 'Yearly',        tpl: '{domain}_{YYYY}@{mail}' },
    { id: 'fulldomain', name: 'Full domain',   tpl: '{full_domain}@{mail}' },
  ];

  const EXAMPLE_DOMAIN = 'example';
  const EXAMPLE_FULL = 'example_com';

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return Math.abs(h).toString(36).padStart(4, '0').slice(0, 4);
  }

  function exampleEmail(id, mail) {
    const m = mail || 'mydomain.com';
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const year = String(now.getFullYear());
    const map = {
      simple:     `${EXAMPLE_DOMAIN}@${m}`,
      random:     `${EXAMPLE_DOMAIN}_x7k2@${m}`,
      hashed:     `${EXAMPLE_DOMAIN}_${hashStr('example.com')}@${m}`,
      dated:      `${EXAMPLE_DOMAIN}.${date}@${m}`,
      yearly:     `${EXAMPLE_DOMAIN}_${year}@${m}`,
      fulldomain: `${EXAMPLE_FULL}@${m}`,
    };
    return map[id] || '';
  }

  // ── State ──

  let mailDomain = '';
  let enabledPatterns = PATTERNS.map((p) => p.id);
  let customEmails = []; // Array of { label: string, email: string }

  // ── DOM refs ──

  const domainInput = document.getElementById('domain');
  const domainPreview = document.getElementById('domain-preview');
  const patternsEl = document.getElementById('patterns');
  const previewEl = document.getElementById('preview');
  const savedEl = document.getElementById('saved');
  const customListEl = document.getElementById('custom-list');
  const customLabelInput = document.getElementById('custom-label');
  const customEmailInput = document.getElementById('custom-email');
  const customAddBtn = document.getElementById('custom-add');

  // ── Render patterns ──

  function renderPatterns() {
    patternsEl.innerHTML = '';
    for (const p of PATTERNS) {
      const row = document.createElement('div');
      row.className = 'pattern-row';

      row.innerHTML = `
        <label class="pattern-toggle">
          <input type="checkbox" data-id="${p.id}"
            ${enabledPatterns.includes(p.id) ? 'checked' : ''}>
          <span class="slider"></span>
        </label>
        <div class="pattern-info">
          <div class="pattern-name">${p.name}</div>
          <div class="pattern-example">${p.tpl}</div>
        </div>
      `;

      row.querySelector('input').addEventListener('change', onToggle);
      patternsEl.appendChild(row);
    }
  }

  function renderPreview() {
    previewEl.innerHTML = '';
    for (const id of enabledPatterns) {
      const p = PATTERNS.find((x) => x.id === id);
      if (!p) continue;
      const item = document.createElement('div');
      item.className = 'preview-item';
      item.innerHTML = `
        <span class="preview-label">${p.name}</span>
        <span class="preview-email">${exampleEmail(id, mailDomain)}</span>
      `;
      previewEl.appendChild(item);
    }
    for (const ce of customEmails) {
      const item = document.createElement('div');
      item.className = 'preview-item';
      item.innerHTML = `
        <span class="preview-label">${escHtml(ce.label || 'Custom')}</span>
        <span class="preview-email">${escHtml(ce.email)}</span>
      `;
      previewEl.appendChild(item);
    }
    if (!enabledPatterns.length && !customEmails.length) {
      previewEl.innerHTML = '<p class="hint">Enable at least one pattern or add a custom email.</p>';
    }
  }

  function renderCustomEmails() {
    customListEl.innerHTML = '';
    for (let i = 0; i < customEmails.length; i++) {
      const ce = customEmails[i];
      const row = document.createElement('div');
      row.className = 'custom-row';
      row.innerHTML = `
        <span class="custom-row-label">${escHtml(ce.label || 'Custom')}</span>
        <span class="custom-row-email">${escHtml(ce.email)}</span>
        <button class="btn-remove" data-index="${i}" title="Remove">&times;</button>
      `;
      row.querySelector('.btn-remove').addEventListener('click', () => {
        customEmails.splice(i, 1);
        renderCustomEmails();
        renderPreview();
        save();
      });
      customListEl.appendChild(row);
    }
  }

  function escHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // ── Events ──

  let saveTimeout = null;

  function save() {
    chrome.storage.sync.set({ mailDomain, enabledPatterns, customEmails });
    savedEl.classList.add('show');
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => savedEl.classList.remove('show'), 1200);
  }

  domainInput.addEventListener('input', () => {
    mailDomain = domainInput.value.trim().toLowerCase();
    domainPreview.textContent = mailDomain || '…';
    renderPreview();
    save();
  });

  function onToggle(e) {
    const id = e.target.dataset.id;
    if (e.target.checked) {
      if (!enabledPatterns.includes(id)) enabledPatterns.push(id);
    } else {
      enabledPatterns = enabledPatterns.filter((x) => x !== id);
    }
    renderPreview();
    save();
  }

  // ── Custom email add ──

  function addCustomEmail() {
    const email = customEmailInput.value.trim();
    if (!email) return;
    const label = customLabelInput.value.trim() || 'Custom';
    customEmails.push({ label, email });
    customLabelInput.value = '';
    customEmailInput.value = '';
    renderCustomEmails();
    renderPreview();
    save();
  }

  customAddBtn.addEventListener('click', addCustomEmail);
  customEmailInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addCustomEmail();
  });
  customLabelInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') customEmailInput.focus();
  });

  // ── Init ──

  chrome.storage.sync.get(['mailDomain', 'enabledPatterns', 'customEmails'], (result) => {
    if (result.mailDomain) {
      mailDomain = result.mailDomain;
      domainInput.value = mailDomain;
      domainPreview.textContent = mailDomain;
    }
    if (result.enabledPatterns) {
      enabledPatterns = result.enabledPatterns;
    }
    if (result.customEmails) {
      customEmails = result.customEmails;
    }
    renderPatterns();
    renderCustomEmails();
    renderPreview();
  });
})();
