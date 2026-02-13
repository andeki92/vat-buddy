// VAT Buddy - Background Script
// Initializes defaults on install

browser.runtime.onInstalled.addListener(() => {
  browser.storage.local
    .get(["whitelist", "vatRate", "badgePosition"])
    .then((result) => {
      const defaults = {};
      if (!result.whitelist) defaults.whitelist = [];
      if (result.vatRate == null) defaults.vatRate = 25;
      if (!result.badgePosition) defaults.badgePosition = "below";
      if (Object.keys(defaults).length > 0) {
        browser.storage.local.set(defaults);
      }
    });
});
