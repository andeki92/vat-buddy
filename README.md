# VAT Buddy

A lightweight browser extension that detects prices in NOK (Norwegian Kroner) on whitelisted websites and shows the price including VAT as a floating overlay badge.

## Features

- Detects NOK prices in common formats (`199 kr`, `kr 1 299,00`, `NOK 199`, `199,-` etc.)
- Adds a clean floating badge showing the VAT-inclusive price
- Configurable VAT rate (default 25%)
- Domain whitelist — only runs on sites you choose
- Badge position: above, below, left, or right of the price
- Norwegian and English UI (switchable from the popup)
- Works on dynamically loaded content (SPAs, infinite scroll)

## Install — Firefox

1. Open `about:debugging#/runtime/this-firefox` in Firefox
2. Click **Load Temporary Add-on...**
3. Select the `manifest.json` file from this folder
4. The VAT Buddy icon appears in your toolbar

> **Note:** Temporary add-ons are removed when Firefox restarts. For a permanent install, either submit to [addons.mozilla.org](https://addons.mozilla.org) or use Firefox Developer Edition with `xpinstall.signatures.required` set to `false` in `about:config`.

## Install — Chrome / Chromium

1. Open `chrome://extensions` in Chrome
2. Enable **Developer mode** (toggle in the top right)
3. Click **Load unpacked**
4. Select this folder
5. The VAT Buddy icon appears in your toolbar

## Usage

Click the toolbar icon to open the popup where you can:

- **Switch language** between English and Norsk
- **Set VAT rate** (default 25%)
- **Choose badge position** (above, below, left, right)
- **Manage your domain whitelist** — add or remove sites
- **Hide/Show** overlays on the current page
- **Rescan** the page after content changes

## Adding a new language

1. Add a translation object in `i18n.js` (copy an existing one and translate the values)
2. Add an `<option>` to the language `<select>` in `popup.html`
3. Create `_locales/<code>/messages.json` for the manifest strings
4. Done

## File structure

```
├── manifest.json       Extension manifest (MV2)
├── i18n.js             Translations and i18n module
├── content.js          Price detection and overlay injection
├── content.css         Overlay styling (position variants)
├── popup.html          Popup UI
├── popup.js            Popup logic
├── background.js       Default settings on install
├── _locales/           Firefox manifest translations
│   ├── en/messages.json
│   └── nb/messages.json
└── icons/
    ├── icon-48.png
    └── icon-96.png
```

## License

MIT
