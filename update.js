const DB_KEY = "ivap_db";
const DEFAULT_FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%234f46e5'/%3E%3Cstop offset='100%25' stop-color='%232563eb'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Ctext x='32' y='41' text-anchor='middle' fill='%23ffffff' font-family='Arial, sans-serif' font-size='21' font-weight='800'%3EVA%3C/text%3E%3C/svg%3E";

const DEFAULT_UPDATE_PAGE_DATA = {
  videoTitle: "কিভাবে সব সার্ভিস অ্যাক্টিভ ও ব্যবহার করবেন? (ভিডিও গাইড)",
  videoSubtitle: "সম্পূর্ণ ভিডিও টিউটোরিয়াল দেখতে এখানে ক্লিক করুন",
  videoBtnText: "Watch Full Tutorial",
  tutorialUrl: "https://www.youtube.com/results?search_query=Visa+Autofill+Extension+Tutorial",
  versionBadge: "☆ VERSION 11.0 — BRAND NEW UPDATES",
  mainHeading: "What's New in v11.0",
  subHeading: "Click any feature below to see step-by-step instructions and exact credit cost.",
  features: [
    {
      id: "feat_startup_captcha",
      icon: "🛡️",
      iconTheme: "mint",
      title: "Startup Captcha Price Drop (0.30 Cr) + 1 Free Refill",
      subtitle: "Cheaper Page 0 auto-captcha, 1 free retry if wrong, and 1-click Turn On button",
      badgeText: "0.30 Cr • 1st Refill FREE",
      badgeTheme: "amber",
      description: "Page 0 Startup Captcha cost is reduced from 0.50 Cr to 0.30 Cr. If the first captcha looks wrong, you get 1 FREE refill right on the page. If Auto Captcha is turned OFF, a quick \"Turn on auto captcha (Only 0.3 credit)\" button lets you turn it on and fill instantly.",
      howToUse: "Go to Visa Application Website (Page 0) > Start Autofill (captcha fills automatically for 0.30 Cr) > If captcha is wrong, click Free Refill if wrong (reloads a new image & fills it for FREE) > Need another retry? Click Refill Captcha (0.30 cr).",
      costSummary: "0.30 Credits for initial solve • 0 Credits (FREE) for 1st Refill • 0.30 Credits for additional retries."
    },
    {
      id: "feat_any_country_autofill",
      icon: "🌍",
      iconTheme: "indigo",
      title: "Any Country Visa Form Autofill",
      subtitle: "Fill out any country visa application form worldwide in one click using saved profiles",
      badgeText: "100% FREE",
      badgeTheme: "green",
      description: "Fill out any country visa application form seamlessly using your saved applicant profiles. Smart field matching detects passport numbers, applicant names, dates of birth, contact numbers, addresses, and travel details across international visa portals.",
      howToUse: "Select or extract an applicant profile > Open any country visa application page in Chrome > Click Autofill Active Visa Tab to populate matching fields automatically.",
      costSummary: "0 Credits (100% FREE for unlimited visa form autofill across all countries)."
    },
    {
      id: "feat_prev_visa",
      icon: "🛂",
      iconTheme: "sky",
      title: "Previous Visa Extraction & Medical Auto-Fill",
      subtitle: "Extract previous visa details & auto-fill hospital/hotel fields without manual typing",
      badgeText: "100% FREE",
      badgeTheme: "green",
      description: "Automatically maps previous visa details, hospital/doctor references, and travel itinerary fields into your applicant profile so returning travelers complete forms faster with zero typing errors.",
      howToUse: "Extract BGD PDF or Passport > Review saved details > Click Autofill Active Visa Tab on the target portal.",
      costSummary: "0 Credits (100% FREE with saved applicant profiles)."
    },
    {
      id: "feat_smart_reupload_pdf",
      icon: "📄",
      iconTheme: "amber",
      title: "Smart Re-Upload & Print-Ready PDFs",
      subtitle: "Smooth photo/document re-upload and clean print-ready Cover Letter, NOC & Undertaking",
      badgeText: "100% FREE",
      badgeTheme: "green",
      description: "Re-attach applicant photos and documents smoothly when portal checks trigger, and generate clean print-ready A4 PDFs directly from saved applicant profiles.",
      howToUse: "Select an applicant profile > Open Additional Services > Choose Cover Letter, NOC, or Undertaking to generate and print.",
      costSummary: "0 Credits for standard templates (custom letter rates apply only if set in Admin Panel)."
    }
  ]
};

function normalizeExternalUrl(rawUrl, fallbackUrl) {
  let u = (rawUrl || "").trim();
  if (!u) return fallbackUrl;
  if (/^file:\/\//i.test(u)) return fallbackUrl;
  if (!/^https?:\/\//i.test(u)) {
    u = "https://" + u.replace(/^\/+/, "");
  }
  try {
    const parsed = new URL(u);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch (e) {}
  return fallbackUrl;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hasChromeStorage() {
  return typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
}

async function loadDb() {
  let loaded = null;
  if (hasChromeStorage()) {
    const res = await chrome.storage.local.get([DB_KEY]);
    loaded = res.ivap_db || null;
  } else {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch (e) {}
  }

  if (!loaded) {
    loaded = {
      users: [],
      adminConfig: {
        adminPassword: "admin123",
        faviconDataUrl: DEFAULT_FAVICON,
        extensionIconDataUrl: "",
        autoOpenUpdatePage: true,
        updatePageData: JSON.parse(JSON.stringify(DEFAULT_UPDATE_PAGE_DATA)),
        servicePrices: {}
      }
    };
  }
  if (!loaded.adminConfig) loaded.adminConfig = {};
  if (!loaded.adminConfig.updatePageData) {
    loaded.adminConfig.updatePageData = JSON.parse(JSON.stringify(DEFAULT_UPDATE_PAGE_DATA));
    if (loaded.adminConfig.tutorialUrl) {
      loaded.adminConfig.updatePageData.tutorialUrl = loaded.adminConfig.tutorialUrl;
    }
  }
  return loaded;
}

async function saveDb(db) {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [DB_KEY]: db });
  } else {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }
}

function renderUpdatePage(db) {
  const favIcon = db.adminConfig?.faviconDataUrl || DEFAULT_FAVICON;
  const logoIcon = db.adminConfig?.extensionIconDataUrl || favIcon;
  document.getElementById("updateFavicon").href = favIcon;
  document.getElementById("updLogoImg").src = logoIcon;

  const upd = {
    ...DEFAULT_UPDATE_PAGE_DATA,
    ...(db.adminConfig?.updatePageData || {})
  };

  const resolvedTutorialUrl = normalizeExternalUrl(
    upd.tutorialUrl || db.adminConfig?.tutorialUrl,
    DEFAULT_UPDATE_PAGE_DATA.tutorialUrl
  );

  document.getElementById("videoGuideTitle").textContent = upd.videoTitle || DEFAULT_UPDATE_PAGE_DATA.videoTitle;
  document.getElementById("videoGuideSubtitle").textContent = upd.videoSubtitle || DEFAULT_UPDATE_PAGE_DATA.videoSubtitle;
  document.getElementById("watchTutorialBtnText").textContent = upd.videoBtnText || DEFAULT_UPDATE_PAGE_DATA.videoBtnText;
  document.getElementById("watchTutorialBtn").href = resolvedTutorialUrl;

  document.getElementById("versionPillBadge").textContent = upd.versionBadge || DEFAULT_UPDATE_PAGE_DATA.versionBadge;
  document.getElementById("updatesMainHeading").textContent = upd.mainHeading || DEFAULT_UPDATE_PAGE_DATA.mainHeading;
  document.getElementById("updatesSubHeading").textContent = upd.subHeading || DEFAULT_UPDATE_PAGE_DATA.subHeading;

  document.getElementById("followFbBtn").href = normalizeExternalUrl(
    db.adminConfig?.facebookUrl,
    "https://www.facebook.com"
  );

  const features = Array.isArray(upd.features) && upd.features.length
    ? upd.features
    : DEFAULT_UPDATE_PAGE_DATA.features;

  const listEl = document.getElementById("updatesAccordionList");
  listEl.innerHTML = features
    .map((f, idx) => {
      const isOpen = idx === 0 ? "open" : "";
      const iconTheme = ["mint", "indigo", "amber", "sky"].includes(f.iconTheme) ? f.iconTheme : "mint";
      const chipTheme = f.badgeTheme === "green" ? "chip-green" : "chip-amber";
      const formattedHow = escapeHtml(f.howToUse || "").replace(/&gt;/g, '<span style="color:#4f46e5;font-weight:800;">&gt;</span>');
      return `
        <div class="acc-card ${isOpen}" data-acc-idx="${idx}">
          <button type="button" class="acc-header">
            <div class="acc-left">
              <div class="acc-icon-box icon-${iconTheme}">${escapeHtml(f.icon || "🛡️")}</div>
              <div class="acc-title-block">
                <strong>${escapeHtml(f.title)}</strong>
                <span>${escapeHtml(f.subtitle)}</span>
              </div>
            </div>
            <div class="acc-right">
              <span class="cost-chip ${chipTheme}">${escapeHtml(f.badgeText)}</span>
              <span class="chevron-circle">⌄</span>
            </div>
          </button>
          <div class="acc-body">
            <p class="acc-desc">${escapeHtml(f.description)}</p>
            <div class="how-to-use-box">
              <div class="how-to-use-label">HOW TO USE</div>
              <div class="how-to-use-text">${formattedHow}</div>
            </div>
            <div class="acc-cost-footer">
              <strong class="lbl">Cost:</strong> ${escapeHtml(f.costSummary)}
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll(".acc-header").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".acc-card");
      card.classList.toggle("open");
    });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const db = await loadDb();
  renderUpdatePage(db);

  const autoChk = document.getElementById("chkAutoOpenUpdate");
  autoChk.checked = db.adminConfig?.autoOpenUpdatePage !== false;
  autoChk.addEventListener("change", async () => {
    db.adminConfig.autoOpenUpdatePage = autoChk.checked;
    await saveDb(db);
  });

  document.getElementById("closeTabBtn").addEventListener("click", () => window.close());

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[DB_KEY]?.newValue) {
        renderUpdatePage(changes[DB_KEY].newValue);
      }
    });
  }
});
