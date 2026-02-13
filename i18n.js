// VAT Buddy - Lightweight i18n module
// All translations live here. To add a language, add a new object to TRANSLATIONS.

// Cross-browser compatibility: Chrome uses `chrome.*`, Firefox uses `browser.*`
if (typeof browser === "undefined") {
  globalThis.browser = chrome;
}

const TRANSLATIONS = {
  en: {
    header_title: "VAT Buddy",
    header_subtitle: "Shows prices incl. VAT",
    status_checking: "Checking...",
    status_active: "Active on this page",
    status_inactive_domain: "Not active (domain not in list)",
    status_inactive: "Not active",
    toggle_btn: "Hide/Show",
    vat_rate_label: "VAT rate",
    position_label: "Position",
    pos_above: "Above",
    pos_below: "Below",
    pos_left: "Left",
    pos_right: "Right",
    whitelist_label: "Whitelist (domains)",
    whitelist_empty: "No domains added",
    whitelist_placeholder: "e.g. your-website.org",
    whitelist_add: "Add",
    rescan_btn: "Rescan page",
    badge_text: "incl. {pct}% VAT:",
    badge_tooltip: "Price including {pct}% VAT",
    language_label: "Language",
  },
  nb: {
    header_title: "VAT Buddy",
    header_subtitle: "Viser priser inkl. MVA",
    status_checking: "Sjekker...",
    status_active: "Aktiv på denne siden",
    status_inactive_domain: "Ikke aktiv (domene ikke i listen)",
    status_inactive: "Ikke aktiv",
    toggle_btn: "Skjul/Vis",
    vat_rate_label: "MVA-sats",
    position_label: "Plassering",
    pos_above: "Over",
    pos_below: "Under",
    pos_left: "Venstre",
    pos_right: "Høyre",
    whitelist_label: "Hviteliste (domener)",
    whitelist_empty: "Ingen domener lagt til",
    whitelist_placeholder: "f.eks. din-nettside.no",
    whitelist_add: "Legg til",
    rescan_btn: "Skann side på nytt",
    badge_text: "inkl. {pct}% MVA:",
    badge_tooltip: "Pris inkludert {pct}% MVA",
    language_label: "Språk",
  },
};

// Supported languages metadata (for the selector)
const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "nb", name: "Norsk" },
];

const i18n = {
  _lang: "en",
  _ready: null,

  // Initialize: load saved preference or detect from browser
  init() {
    if (this._ready) return this._ready;
    this._ready = browser.storage.local.get("i18n_language").then((result) => {
      if (result.i18n_language && TRANSLATIONS[result.i18n_language]) {
        this._lang = result.i18n_language;
      } else {
        // Auto-detect from browser locale
        const uiLang =
          typeof browser.i18n !== "undefined"
            ? browser.i18n.getUILanguage()
            : navigator.language;
        const base = uiLang.split("-")[0].toLowerCase();
        const map = { no: "nb", nb: "nb", nn: "nb", en: "en" };
        this._lang = map[base] && TRANSLATIONS[map[base]] ? map[base] : "en";
      }
    });
    return this._ready;
  },

  // Get translated string, with optional {placeholder} interpolation
  t(key, params) {
    const dict = TRANSLATIONS[this._lang] || TRANSLATIONS.en;
    let str = dict[key] || TRANSLATIONS.en[key] || key;
    if (params) {
      str = str.replace(/\{(\w+)\}/g, (_, k) =>
        params[k] != null ? params[k] : `{${k}}`,
      );
    }
    return str;
  },

  // Change language and persist
  async setLanguage(code) {
    if (!TRANSLATIONS[code]) return;
    this._lang = code;
    await browser.storage.local.set({ i18n_language: code });
  },

  getLanguage() {
    return this._lang;
  },

  getLanguages() {
    return LANGUAGES;
  },
};
