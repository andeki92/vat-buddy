// VAT Buddy - Popup Script

const DEFAULT_WHITELIST = [];

const whitelistEl = document.getElementById("whitelist");
const domainInput = document.getElementById("domainInput");
const addBtn = document.getElementById("addBtn");
const toggleBtn = document.getElementById("toggleBtn");
const rescanBtn = document.getElementById("rescanBtn");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const posButtons = document.querySelectorAll(".pos-btn");
const vatInput = document.getElementById("vatInput");
const langSelect = document.getElementById("langSelect");

// ── i18n helpers ──

function applyTranslations() {
  // Translate textContent
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = i18n.t(el.getAttribute("data-i18n"));
  });
  // Translate placeholders
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = i18n.t(el.getAttribute("data-i18n-placeholder"));
  });
}

// ── Whitelist ──

function loadWhitelist() {
  browser.storage.local.get("whitelist").then((result) => {
    const whitelist = result.whitelist || DEFAULT_WHITELIST;
    renderWhitelist(whitelist);
  });
}

function renderWhitelist(whitelist) {
  whitelistEl.innerHTML = "";

  if (whitelist.length === 0) {
    whitelistEl.innerHTML = `<div class="empty-msg">${i18n.t("whitelist_empty")}</div>`;
    return;
  }

  whitelist.forEach((domain) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="domain">${domain}</span>
      <button class="remove-btn" data-domain="${domain}">&times;</button>
    `;
    whitelistEl.appendChild(li);
  });

  document.querySelectorAll(".remove-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeDomain(btn.dataset.domain);
    });
  });
}

function addDomain() {
  let domain = domainInput.value.trim().toLowerCase();
  if (!domain) return;

  domain = domain
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");

  if (!domain || !domain.includes(".")) {
    domainInput.style.borderColor = "#cc3333";
    setTimeout(() => (domainInput.style.borderColor = ""), 1500);
    return;
  }

  browser.storage.local.get("whitelist").then((result) => {
    const whitelist = result.whitelist || DEFAULT_WHITELIST;
    if (!whitelist.includes(domain)) {
      whitelist.push(domain);
      browser.storage.local.set({ whitelist }).then(() => {
        loadWhitelist();
        domainInput.value = "";
        notifyContentScript("rescan");
      });
    } else {
      domainInput.value = "";
    }
  });
}

function removeDomain(domain) {
  browser.storage.local.get("whitelist").then((result) => {
    let whitelist = result.whitelist || DEFAULT_WHITELIST;
    whitelist = whitelist.filter((d) => d !== domain);
    browser.storage.local.set({ whitelist }).then(() => {
      loadWhitelist();
      notifyContentScript("rescan");
    });
  });
}

function notifyContentScript(action, extra) {
  browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    if (tabs[0]) {
      browser.tabs
        .sendMessage(tabs[0].id, { action, ...extra })
        .catch(() => {});
    }
  });
}

// ── Status ──

function setStatus(active, textKey) {
  statusDot.className = active ? "status-dot active" : "status-dot inactive";
  statusText.textContent = i18n.t(textKey);
}

function checkStatus() {
  browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    if (tabs[0]) {
      browser.tabs
        .sendMessage(tabs[0].id, { action: "checkStatus" })
        .then((response) => {
          if (response && response.whitelisted) {
            setStatus(true, "status_active");
          } else {
            setStatus(false, "status_inactive_domain");
          }
        })
        .catch(() => {
          setStatus(false, "status_inactive");
        });
    }
  });
}

// ── VAT rate ──

function loadVatRate() {
  browser.storage.local.get("vatRate").then((result) => {
    vatInput.value = result.vatRate != null ? result.vatRate : 25;
  });
}

function saveVatRate() {
  const val = parseFloat(vatInput.value);
  if (isNaN(val) || val < 0 || val > 100) return;
  browser.storage.local.set({ vatRate: val }).then(() => {
    notifyContentScript("setVatRate", { vatRate: val });
  });
}

// ── Position ──

function loadPosition() {
  browser.storage.local.get("badgePosition").then((result) => {
    const pos = result.badgePosition || "below";
    posButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.pos === pos);
    });
  });
}

function setPosition(pos) {
  browser.storage.local.set({ badgePosition: pos }).then(() => {
    posButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.pos === pos);
    });
    notifyContentScript("setPosition", { position: pos });
  });
}

// ── Language ──

function loadLanguage() {
  langSelect.value = i18n.getLanguage();
}

async function changeLanguage(code) {
  await i18n.setLanguage(code);
  applyTranslations();
  // Re-render dynamic content that uses i18n
  loadWhitelist();
  checkStatus();
  // Notify content script
  notifyContentScript("languageChanged", { language: code });
}

// ── Event listeners ──

addBtn.addEventListener("click", addDomain);
domainInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") addDomain();
});
toggleBtn.addEventListener("click", () => notifyContentScript("toggle"));
rescanBtn.addEventListener("click", () => notifyContentScript("rescan"));
posButtons.forEach((btn) => {
  btn.addEventListener("click", () => setPosition(btn.dataset.pos));
});
vatInput.addEventListener("change", saveVatRate);
vatInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") saveVatRate();
});
langSelect.addEventListener("change", (e) => changeLanguage(e.target.value));

// ── Init ──

i18n.init().then(() => {
  applyTranslations();
  loadLanguage();
  loadWhitelist();
  loadPosition();
  loadVatRate();
  checkStatus();
});
