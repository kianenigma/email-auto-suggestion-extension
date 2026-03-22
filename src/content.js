(function () {
  'use strict';

  // ── Config ────────────────────────────────────────────────────────────────

  let config = {
    mailDomain: '',
    enabledPatterns: ['simple', 'random', 'hashed', 'dated', 'yearly', 'fulldomain'],
    customEmails: [],
  };

  function loadConfig() {
    return chrome.storage.sync.get(['mailDomain', 'enabledPatterns', 'customEmails']).then((r) => {
      if (r.mailDomain) config.mailDomain = r.mailDomain;
      if (r.enabledPatterns) config.enabledPatterns = r.enabledPatterns;
      if (r.customEmails) config.customEmails = r.customEmails;
    });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes.mailDomain) config.mailDomain = changes.mailDomain.newValue;
    if (changes.enabledPatterns) config.enabledPatterns = changes.enabledPatterns.newValue;
    if (changes.customEmails) config.customEmails = changes.customEmails.newValue;
  });

  // ── Domain helpers ────────────────────────────────────────────────────────

  const TWO_PART_TLDS = new Set([
    'co.uk', 'co.nz', 'co.jp', 'co.kr', 'co.in', 'co.za', 'co.id',
    'com.au', 'com.br', 'com.mx', 'com.ar', 'com.tw', 'com.sg',
    'org.uk', 'org.au', 'net.au', 'ac.uk', 'gov.uk',
  ]);

  function getSiteDomain() {
    const host = location.hostname.replace(/^www\./, '');
    const parts = host.split('.');
    const lastTwo = parts.slice(-2).join('.');
    if (TWO_PART_TLDS.has(lastTwo) && parts.length >= 3) {
      return parts[parts.length - 3];
    }
    return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
  }

  function getFullDomain() {
    return location.hostname.replace(/^www\./, '');
  }

  function randomChars(n) {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    const arr = new Uint8Array(n);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => chars[b % chars.length]).join('');
  }

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return Math.abs(h).toString(36).padStart(4, '0').slice(0, 4);
  }

  // ── Patterns ──────────────────────────────────────────────────────────────

  function getPatterns() {
    const d = getSiteDomain();
    const fd = getFullDomain().replace(/\./g, '_');
    const mail = config.mailDomain;
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const year = String(now.getFullYear());
    const hash = hashStr(getFullDomain());

    return {
      simple:     { label: 'Simple',        email: `${d}@${mail}` },
      random:     { label: 'Random',        email: `${d}_${randomChars(4)}@${mail}` },
      hashed:     { label: 'Deterministic', email: `${d}_${hash}@${mail}` },
      dated:      { label: 'Dated',         email: `${d}.${date}@${mail}` },
      yearly:     { label: 'Yearly',        email: `${d}_${year}@${mail}` },
      fulldomain: { label: 'Full domain',   email: `${fd}@${mail}` },
    };
  }

  // ── Suggestion UI (Shadow DOM) ────────────────────────────────────────────

  const STYLES = `
    :host {
      all: initial;
      position: fixed;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
    }
    .ef-dropdown {
      background: #fff;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0,0,0,.12);
      padding: 4px 0;
      min-width: 280px;
      max-width: 420px;
      overflow: hidden;
    }
    .ef-header {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px 6px;
      font-size: 11px;
      font-weight: 600;
      color: #888;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid #f0f0f0;
    }
    .ef-header-icon {
      font-size: 13px;
    }
    .ef-item {
      display: flex;
      align-items: center;
      padding: 7px 12px;
      cursor: pointer;
      gap: 10px;
      transition: background 0.1s;
    }
    .ef-item:hover {
      background: #f0f4ff;
    }
    .ef-label {
      flex-shrink: 0;
      font-size: 10px;
      font-weight: 600;
      color: #555;
      background: #f0f0f0;
      border-radius: 4px;
      padding: 2px 6px;
      min-width: 72px;
      text-align: center;
    }
    .ef-email {
      color: #222;
      font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Consolas', monospace;
      font-size: 12px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ef-divider {
      height: 1px;
      background: #f0f0f0;
      margin: 4px 0;
    }
    .ef-label-custom {
      background: #e0e8f7;
      color: #3a6bd5;
    }
    .ef-empty {
      padding: 12px;
      color: #999;
      text-align: center;
      font-size: 12px;
      line-height: 1.5;
    }
    @media (prefers-color-scheme: dark) {
      .ef-dropdown {
        background: #1e1e1e;
        border-color: #333;
        box-shadow: 0 4px 20px rgba(0,0,0,.4);
      }
      .ef-header { color: #888; border-bottom-color: #333; }
      .ef-item:hover { background: #2a2d3a; }
      .ef-label { background: #333; color: #bbb; }
      .ef-email { color: #ddd; }
      .ef-divider { background: #333; }
      .ef-label-custom { background: #1e2a45; color: #7ba4e8; }
      .ef-empty { color: #777; }
    }
  `;

  let hostEl = null;
  let shadow = null;
  let activeInput = null;

  function ensureHost() {
    if (hostEl) return;
    hostEl = document.createElement('email-filler-ext');
    shadow = hostEl.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = STYLES;
    shadow.appendChild(style);
    document.body.appendChild(hostEl);
  }

  function showDropdown(inputEl) {
    ensureHost();
    activeInput = inputEl;

    const old = shadow.querySelector('.ef-dropdown');
    if (old) old.remove();

    const wrap = document.createElement('div');
    wrap.className = 'ef-dropdown';

    const hasPatterns = config.mailDomain && config.enabledPatterns.length;
    const hasCustom = config.customEmails.length > 0;

    if (!hasPatterns && !hasCustom) {
      wrap.innerHTML = '<div class="ef-empty">Set your mail domain in the<br><b>Email Filler</b> extension settings.</div>';
      shadow.appendChild(wrap);
      positionDropdown(inputEl);
      return;
    }

    const header = document.createElement('div');
    header.className = 'ef-header';
    header.innerHTML = '<span class="ef-header-icon">@</span> Email Filler';
    wrap.appendChild(header);

    function addItem(labelText, emailText, isCustom) {
      const item = document.createElement('div');
      item.className = 'ef-item';
      item.setAttribute('role', 'option');

      const label = document.createElement('span');
      label.className = 'ef-label' + (isCustom ? ' ef-label-custom' : '');
      label.textContent = labelText;

      const email = document.createElement('span');
      email.className = 'ef-email';
      email.textContent = emailText;

      item.appendChild(label);
      item.appendChild(email);

      item.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fillInput(inputEl, emailText);
        hideDropdown();
      });

      wrap.appendChild(item);
    }

    if (hasPatterns) {
      const patterns = getPatterns();
      for (const id of config.enabledPatterns) {
        const p = patterns[id];
        if (p) addItem(p.label, p.email);
      }
    }

    if (hasPatterns && hasCustom) {
      const divider = document.createElement('div');
      divider.className = 'ef-divider';
      wrap.appendChild(divider);
    }

    for (const ce of config.customEmails) {
      addItem(ce.label || 'Custom', ce.email, true);
    }

    shadow.appendChild(wrap);
    positionDropdown(inputEl);
  }

  function positionDropdown(inputEl) {
    const rect = inputEl.getBoundingClientRect();
    hostEl.style.display = 'block';
    hostEl.style.position = 'fixed';
    hostEl.style.left = `${rect.left}px`;
    hostEl.style.top = `${rect.bottom + 4}px`;
    hostEl.style.zIndex = '2147483647';

    requestAnimationFrame(() => {
      const dropdown = shadow.querySelector('.ef-dropdown');
      if (!dropdown) return;
      const dRect = dropdown.getBoundingClientRect();
      if (rect.bottom + 4 + dRect.height > window.innerHeight) {
        hostEl.style.top = `${rect.top - dRect.height - 4}px`;
      }
      if (rect.left + dRect.width > window.innerWidth) {
        hostEl.style.left = `${window.innerWidth - dRect.width - 8}px`;
      }
    });
  }

  function hideDropdown() {
    if (hostEl) hostEl.style.display = 'none';
    activeInput = null;
  }

  function fillInput(inputEl, value) {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set;
    if (nativeSetter) {
      nativeSetter.call(inputEl, value);
    } else {
      inputEl.value = value;
    }
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // ── Email field detection ─────────────────────────────────────────────────

  const EMAIL_SELECTORS = [
    'input[type="email"]',
    'input[autocomplete="email"]',
    'input[name*="email" i]',
    'input[id*="email" i]',
    'input[placeholder*="email" i]',
  ].join(', ');

  function isEmailField(el) {
    return (
      el.tagName === 'INPUT' &&
      el.type !== 'hidden' &&
      el.type !== 'password' &&
      el.matches(EMAIL_SELECTORS)
    );
  }

  function attachListeners(el) {
    if (el.dataset.efBound) return;
    el.dataset.efBound = '1';
    el.addEventListener('focus', () => showDropdown(el));
    el.addEventListener('blur', () => setTimeout(hideDropdown, 200));
  }

  function scan(root) {
    (root || document).querySelectorAll(EMAIL_SELECTORS).forEach(attachListeners);
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  loadConfig().then(() => {
    scan();

    new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (isEmailField(node)) attachListeners(node);
          if (node.querySelectorAll) scan(node);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeInput) hideDropdown();
  });
})();
