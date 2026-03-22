# Email Filler

A browser extension that suggests per-site email aliases when you focus an email input field. Designed for use with a **catch-all email domain** — every website gets its own unique address.

## Patterns

| Pattern       | Example (on amazon.com)          |
|---------------|----------------------------------|
| Simple        | `amazon@yourdomain.com`          |
| Random        | `amazon_x7k2@yourdomain.com`    |
| Deterministic | `amazon_h3f9@yourdomain.com`    |
| Dated         | `amazon.20260322@yourdomain.com` |
| Yearly        | `amazon_2026@yourdomain.com`     |
| Full domain   | `amazon_com@yourdomain.com`      |

The **Deterministic** pattern always produces the same hash for a given domain, so you get a consistent suggestion every visit.

You can also add **custom static emails** (e.g. personal, work) that appear on every site alongside the generated patterns.

## How it works

- A content script detects email input fields (`type="email"`, `name`/`id`/`placeholder` containing "email", `autocomplete="email"`)
- On focus, a suggestion dropdown appears below the field (rendered in a Shadow DOM to avoid style conflicts)
- Click a suggestion to fill the field (uses native setter for React/Vue/Angular compatibility)
- A `MutationObserver` handles dynamically added fields (SPAs)
- Supports dark mode via `prefers-color-scheme`

## Build

```bash
./build.sh
```

This creates:

```
dist/
  chrome/     # Chrome Manifest V3
  firefox/    # Firefox Manifest V3
```

## Install

### Chrome

1. Go to `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `dist/chrome/` directory

### Firefox

1. Go to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select `dist/firefox/manifest.json`

## Configuration

Click the extension icon in the toolbar to open settings:

1. **Mail domain** — set your catch-all domain (e.g. `mydomain.com`)
2. **Patterns** — toggle which generated patterns appear in suggestions
3. **Custom emails** — add static email addresses that show on every site

## Project structure

```
src/
  manifest.json          # Chrome manifest (Manifest V3)
  manifest.firefox.json  # Firefox manifest (Manifest V3)
  content.js             # Content script — field detection + suggestion dropdown
  background.js          # Service worker — sets default config on install
  popup.html             # Settings popup markup
  popup.js               # Settings popup logic
  popup.css              # Settings popup styles
build.sh                 # Copies src/ into dist/chrome/ and dist/firefox/
```
