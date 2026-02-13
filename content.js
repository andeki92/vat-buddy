// VAT Buddy - Content Script
// Finds prices in NOK on whitelisted sites and shows VAT overlay

const DEFAULT_VAT_RATE = 0.25;

let vatRate = DEFAULT_VAT_RATE;
let isWhitelisted = false;
let overlaysVisible = true;
let badgePosition = "below"; // 'above', 'below', 'left', 'right'

// i18n.js is loaded before this script (via manifest content_scripts)
// Initialize i18n for the content script context
const _i18nReady = i18n.init();

// Check if current site is whitelisted
function checkWhitelist() {
  const hostname = window.location.hostname.replace(/^www\./, "");
  browser.storage.local
    .get(["whitelist", "badgePosition", "vatRate"])
    .then((result) => {
      const whitelist = result.whitelist || [];
      badgePosition = result.badgePosition || "below";
      vatRate =
        result.vatRate != null ? result.vatRate / 100 : DEFAULT_VAT_RATE;
      isWhitelisted = whitelist.some((domain) => {
        const clean = domain.replace(/^www\./, "");
        return hostname === clean || hostname.endsWith("." + clean);
      });
      if (isWhitelisted) {
        scanAndOverlay();
        observeDOM();
      }
    });
}

// Regex patterns for NOK prices
// Matches patterns like: 199 kr, 199,00 kr, kr 199, 1 299 kr, 1.299,00 kr, 199,- kr, NOK 199, etc.
const pricePatterns = [
  // "kr 1 234,56" or "kr 1234" or "Kr. 199" (kr before number)
  /(?:kr\.?\s*)(\d{1,3}(?:[\s.]\d{3})*(?:,\d{2})?(?:,-)?)/gi,
  // "1 234,56 kr" or "199,- kr" or "199 Kr" (kr after number)
  /(\d{1,3}(?:[\s.]\d{3})*(?:,\d{2})?(?:,-)?)(?:\s*kr\.?)/gi,
  // "NOK 1 234,56" or "1 234,56 NOK"
  /(?:NOK\s*)(\d{1,3}(?:[\s.]\d{3})*(?:,\d{2})?(?:,-)?)/gi,
  /(\d{1,3}(?:[\s.]\d{3})*(?:,\d{2})?(?:,-)?)(?:\s*NOK)/gi,
];

// Parse a Norwegian-formatted price string to a number
function parseNOKPrice(priceStr) {
  let cleaned = priceStr.trim();
  // Remove thousands separators (spaces or dots)
  // Norwegian format: 1.234,56 or 1 234,56
  cleaned = cleaned.replace(/\s/g, ""); // remove spaces
  cleaned = cleaned.replace(/,-$/, ""); // remove trailing ,-

  // If has both dots and commas, dots are thousands separators
  if (cleaned.includes(".") && cleaned.includes(",")) {
    cleaned = cleaned.replace(/\./g, "");
    cleaned = cleaned.replace(",", ".");
  } else if (cleaned.includes(",")) {
    // Comma is decimal separator
    cleaned = cleaned.replace(",", ".");
  }
  // If only dots and the last dot has 2 digits after it, it might be decimal
  // But in Norwegian context, standalone dots are usually thousands separators
  // We'll keep dots as-is if no comma present (could be 1.299 = 1299)
  else if (cleaned.includes(".")) {
    // Check if it looks like a thousands separator (digits after dot are 3)
    const parts = cleaned.split(".");
    if (parts.length === 2 && parts[1].length === 3) {
      cleaned = cleaned.replace(".", ""); // thousands separator
    }
    // Otherwise keep as decimal
  }

  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

// Format number back to Norwegian format
function formatNOK(num) {
  // Round to nearest whole number for clean display, or 2 decimals
  if (num % 1 === 0) {
    return num.toLocaleString("nb-NO") + " kr";
  }
  return (
    num.toLocaleString("nb-NO", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " kr"
  );
}

// Already-processed marker
const PROCESSED_ATTR = "data-vat-processed";

// Find text nodes containing prices and add overlays
function scanAndOverlay() {
  if (!isWhitelisted || !overlaysVisible) return;

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        // Skip script/style/already processed
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName.toLowerCase();
        if (tag === "script" || tag === "style" || tag === "noscript") {
          return NodeFilter.FILTER_REJECT;
        }
        if (
          parent.closest(".vat-overlay-badge") ||
          parent.classList?.contains("vat-overlay-badge")
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        if (parent.hasAttribute(PROCESSED_ATTR)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    },
  );

  const textNodes = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  for (const textNode of textNodes) {
    const text = textNode.textContent;
    if (!text || text.trim().length === 0) continue;

    // Try each pattern
    for (const pattern of pricePatterns) {
      pattern.lastIndex = 0;
      const match = pattern.exec(text);
      if (match) {
        const priceStr = match[1];
        const price = parseNOKPrice(priceStr);
        if (price !== null && price > 0 && price < 10000000) {
          const priceWithVat = price * (1 + vatRate);
          addOverlay(textNode.parentElement, priceWithVat);
          textNode.parentElement.setAttribute(PROCESSED_ATTR, "true");
          break; // One overlay per element
        }
      }
    }
  }
}

// Add a floating VAT tooltip above the price element
function addOverlay(element, vatPrice) {
  // Don't double-add
  if (element.closest(".vat-overlay-wrapper")) return;
  if (element.querySelector(".vat-overlay-badge")) return;

  // Wrap the price element in a relative container
  const wrapper = document.createElement("span");
  wrapper.className = "vat-overlay-wrapper";
  element.parentNode.insertBefore(wrapper, element);
  wrapper.appendChild(element);

  // Create the floating badge with position class
  const badge = document.createElement("span");
  badge.className = `vat-overlay-badge vat-pos-${badgePosition}`;
  const vatPct = Math.round(vatRate * 100);
  const badgeLabel = i18n.t("badge_text", { pct: vatPct });
  badge.innerHTML = `${badgeLabel} <span class="vat-amount">${formatNOK(vatPrice)}</span>`;
  badge.title = i18n.t("badge_tooltip", { pct: vatPct });

  wrapper.appendChild(badge);
}

// Remove all overlays and unwrap elements
function removeAllOverlays() {
  document.querySelectorAll(".vat-overlay-badge").forEach((b) => b.remove());
  document.querySelectorAll(".vat-overlay-wrapper").forEach((w) => {
    while (w.firstChild) w.parentNode.insertBefore(w.firstChild, w);
    w.remove();
  });
  document
    .querySelectorAll(`[${PROCESSED_ATTR}]`)
    .forEach((el) => el.removeAttribute(PROCESSED_ATTR));
}

// Watch for dynamically loaded content
function observeDOM() {
  const observer = new MutationObserver((mutations) => {
    let shouldRescan = false;
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        for (const node of mutation.addedNodes) {
          if (
            node.nodeType === Node.ELEMENT_NODE &&
            !node.classList?.contains("vat-overlay-badge")
          ) {
            shouldRescan = true;
            break;
          }
        }
      }
      if (shouldRescan) break;
    }
    if (shouldRescan) {
      // Debounce
      clearTimeout(observeDOM._timer);
      observeDOM._timer = setTimeout(scanAndOverlay, 500);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

// Listen for messages from popup (toggle, re-scan, etc.)
browser.runtime.onMessage.addListener((message) => {
  if (message.action === "toggle") {
    overlaysVisible = !overlaysVisible;
    const badges = document.querySelectorAll(".vat-overlay-badge");
    badges.forEach((b) => {
      b.style.display = overlaysVisible ? "" : "none";
    });
  }
  if (message.action === "rescan") {
    removeAllOverlays();
    checkWhitelist();
  }
  if (message.action === "setVatRate") {
    vatRate =
      message.vatRate != null ? message.vatRate / 100 : DEFAULT_VAT_RATE;
    removeAllOverlays();
    scanAndOverlay();
  }
  if (message.action === "languageChanged") {
    i18n.setLanguage(message.language).then(() => {
      // Re-render all overlays with new language
      removeAllOverlays();
      scanAndOverlay();
    });
  }
  if (message.action === "setPosition") {
    badgePosition = message.position || "below";
    // Update all existing badges
    document.querySelectorAll(".vat-overlay-badge").forEach((b) => {
      b.className = `vat-overlay-badge vat-pos-${badgePosition}`;
    });
  }
  if (message.action === "checkStatus") {
    return Promise.resolve({
      whitelisted: isWhitelisted,
      visible: overlaysVisible,
      position: badgePosition,
    });
  }
});

// Start after i18n is ready
_i18nReady.then(() => checkWhitelist());
