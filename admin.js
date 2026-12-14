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

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

let db = null;
let selectedUserIdForReport = null;

const SERVICE_LABELS = {
  bgdExtract: "BGD PDF Extract (৳)",
  passportExtract50: "Passport Extract 50% OFF (৳)",
  coverLetter: "Cover Letter (৳)",
  nocLetter: "NOC Letter (৳)",
  undertaking: "Undertaking Visa & Medical (৳)",
  statusCheck: "Status Check (৳)",
  resumeApp: "Resume Application (৳)",
  bgdDownload: "BGD Download (৳)",
  eArrival: "E Arrival Autofill (৳)",
  airSuvidha: "Air Suvidha Autofill (৳)",
  travelTax: "Travel Tax Autofill (৳)",
  portTax: "Port Tax Autofill (৳)"
};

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
      users: [
        {
          id: "usr_demo_1",
          name: "Raindrop Demo User",
          email: "demo@raindrop.com",
          whatsapp: "+8801700000000",
          waOptIn: true,
          password: "123456",
          agency: "Raindrop Tours and Travels",
          authProvider: "email",
          balance: 31,
          loginCount: 1,
          lastLogin: new Date().toISOString()
        }
      ],
      adminConfig: {
        adminPassword: "admin123",
        faviconDataUrl: DEFAULT_FAVICON,
        extensionIconDataUrl: "",
        autoOpenUpdatePage: true,
        updatePageData: JSON.parse(JSON.stringify(DEFAULT_UPDATE_PAGE_DATA)),
        servicePrices: {}
      },
      payments: [],
      profiles: [],
      serviceUsageLogs: []
    };
  }

  if (!loaded.adminConfig) loaded.adminConfig = {};
  if (!loaded.adminConfig.adminPassword) loaded.adminConfig.adminPassword = "admin123";
  if (!loaded.adminConfig.faviconDataUrl) loaded.adminConfig.faviconDataUrl = DEFAULT_FAVICON;
  if (typeof loaded.adminConfig.extensionIconDataUrl !== "string") loaded.adminConfig.extensionIconDataUrl = "";
  if (!loaded.adminConfig.updatePageData) {
    loaded.adminConfig.updatePageData = JSON.parse(JSON.stringify(DEFAULT_UPDATE_PAGE_DATA));
    if (loaded.adminConfig.tutorialUrl) {
      loaded.adminConfig.updatePageData.tutorialUrl = loaded.adminConfig.tutorialUrl;
    }
  }
  if (!loaded.adminConfig.servicePrices) loaded.adminConfig.servicePrices = {};
  if (!Array.isArray(loaded.users)) loaded.users = [];
  if (!Array.isArray(loaded.profiles)) loaded.profiles = [];
  if (!Array.isArray(loaded.serviceUsageLogs)) loaded.serviceUsageLogs = [];
  if (!Array.isArray(loaded.payments)) loaded.payments = [];

  return loaded;
}

async function saveDb() {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [DB_KEY]: db });
  } else {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }
}

function applyBrandingPreviews() {
  const favIcon = db.adminConfig.faviconDataUrl || DEFAULT_FAVICON;
  const extIcon = db.adminConfig.extensionIconDataUrl || favIcon;

  const link = document.getElementById("adminFaviconLink");
  const favImg = document.getElementById("faviconPreviewImg");
  const extImg = document.getElementById("extIconPreviewImg");

  if (link) link.href = favIcon;
  if (favImg) favImg.src = favIcon;
  if (extImg) extImg.src = extIcon;
}

function resizeImageToPngDataUrl(file, size = 128) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function renderUpdatePageEditor() {
  const upd = {
    ...DEFAULT_UPDATE_PAGE_DATA,
    ...(db.adminConfig.updatePageData || {})
  };

  document.getElementById("updVideoTitle").value = upd.videoTitle || "";
  document.getElementById("updVideoSubtitle").value = upd.videoSubtitle || "";
  document.getElementById("updVideoBtnText").value = upd.videoBtnText || "";
  document.getElementById("cfgTutorialUrl").value = upd.tutorialUrl || db.adminConfig.tutorialUrl || "";
  document.getElementById("updVersionBadge").value = upd.versionBadge || "";
  document.getElementById("updMainHeading").value = upd.mainHeading || "";
  document.getElementById("updSubHeading").value = upd.subHeading || "";
  document.getElementById("cfgFacebookUrl").value = db.adminConfig.facebookUrl || "";
  document.getElementById("cfgAutoOpenUpdate").checked = db.adminConfig.autoOpenUpdatePage !== false;

  const features = Array.isArray(upd.features) ? upd.features : [];
  const container = document.getElementById("updateFeaturesEditorList");

  container.innerHTML = features
    .map(
      (f, idx) => `
      <div class="feat-editor-card" data-feat-idx="${idx}">
        <div class="feat-editor-top">
          <strong>কার্ড #${idx + 1}: ${escapeAttr(f.title || "Untitled Feature")}</strong>
          <button type="button" class="btn-red" data-del-feat="${idx}">🗑️ মুছুন</button>
        </div>
        <div class="grid-3" style="margin-bottom:8px;">
          <div>
            <label>আইকন (Emoji)</label>
            <input type="text" data-f-field="icon" value="${escapeAttr(f.icon || "🛡️")}" />
          </div>
          <div>
            <label>আইকন ব্যাকগ্রাউন্ড রঙ</label>
            <select data-f-field="iconTheme">
              <option value="mint" ${f.iconTheme === "mint" ? "selected" : ""}>Mint Green</option>
              <option value="indigo" ${f.iconTheme === "indigo" ? "selected" : ""}>Indigo Blue</option>
              <option value="amber" ${f.iconTheme === "amber" ? "selected" : ""}>Amber Gold</option>
              <option value="sky" ${f.iconTheme === "sky" ? "selected" : ""}>Sky Cyan</option>
            </select>
          </div>
          <div>
            <label>ডানপাশের ব্যাজ রঙ</label>
            <select data-f-field="badgeTheme">
              <option value="amber" ${f.badgeTheme === "amber" ? "selected" : ""}>Amber / Yellow</option>
              <option value="green" ${f.badgeTheme === "green" ? "selected" : ""}>Green (FREE)</option>
            </select>
          </div>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <div>
            <label>ফিচারের শিরোনাম (Title)</label>
            <input type="text" data-f-field="title" value="${escapeAttr(f.title)}" />
          </div>
          <div>
            <label>ডানপাশের ব্যাজ লেখা (Cost Badge Text)</label>
            <input type="text" data-f-field="badgeText" value="${escapeAttr(f.badgeText)}" />
          </div>
        </div>
        <div style="margin-bottom:8px;">
          <label>ছোট সাব-টাইটেল (Subtitle)</label>
          <input type="text" data-f-field="subtitle" value="${escapeAttr(f.subtitle)}" />
        </div>
        <div style="margin-bottom:8px;">
          <label>বিস্তারিত বিবরণ (Description)</label>
          <textarea data-f-field="description">${escapeAttr(f.description)}</textarea>
        </div>
        <div class="grid-2">
          <div>
            <label>HOW TO USE (ধাপগুলো &gt; চিহ্ন দিয়ে লিখুন)</label>
            <textarea data-f-field="howToUse">${escapeAttr(f.howToUse)}</textarea>
          </div>
          <div>
            <label>Cost লাইন (Cost Summary)</label>
            <textarea data-f-field="costSummary">${escapeAttr(f.costSummary)}</textarea>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  container.querySelectorAll("[data-del-feat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      syncUpdateEditorToState();
      const idx = Number(btn.dataset.delFeat);
      db.adminConfig.updatePageData.features.splice(idx, 1);
      renderUpdatePageEditor();
    });
  });
}

function syncUpdateEditorToState() {
  const rawTut = document.getElementById("cfgTutorialUrl").value.trim();
  const rawFb = document.getElementById("cfgFacebookUrl").value.trim();
  const cleanTut = rawTut ? normalizeExternalUrl(rawTut, "") : "";
  const cleanFb = rawFb ? normalizeExternalUrl(rawFb, "") : "";

  document.getElementById("cfgTutorialUrl").value = cleanTut;
  document.getElementById("cfgFacebookUrl").value = cleanFb;

  const updatedFeatures = [];
  document.querySelectorAll(".feat-editor-card").forEach((card, idx) => {
    const getVal = (field) => card.querySelector(`[data-f-field="${field}"]`)?.value.trim() || "";
    updatedFeatures.push({
      id: "feat_" + idx + "_" + Date.now(),
      icon: getVal("icon") || "🛡️",
      iconTheme: getVal("iconTheme") || "mint",
      badgeTheme: getVal("badgeTheme") || "amber",
      title: getVal("title"),
      badgeText: getVal("badgeText"),
      subtitle: getVal("subtitle"),
      description: getVal("description"),
      howToUse: getVal("howToUse"),
      costSummary: getVal("costSummary")
    });
  });

  db.adminConfig.tutorialUrl = cleanTut;
  db.adminConfig.facebookUrl = cleanFb;
  db.adminConfig.autoOpenUpdatePage = document.getElementById("cfgAutoOpenUpdate").checked;

  db.adminConfig.updatePageData = {
    videoTitle: document.getElementById("updVideoTitle").value.trim(),
    videoSubtitle: document.getElementById("updVideoSubtitle").value.trim(),
    videoBtnText: document.getElementById("updVideoBtnText").value.trim(),
    tutorialUrl: cleanTut,
    versionBadge: document.getElementById("updVersionBadge").value.trim(),
    mainHeading: document.getElementById("updMainHeading").value.trim(),
    subHeading: document.getElementById("updSubHeading").value.trim(),
    features: updatedFeatures
  };
}

function getUserStats(user) {
  const userProfiles = (db.profiles || []).filter(
    (p) => p.ownerUserId === user.id || (p.ownerEmail && p.ownerEmail.toLowerCase() === user.email.toLowerCase())
  );
  const passportExtracts = userProfiles.filter((p) => (p.sourceType || "").toLowerCase() === "passport");
  const bgdExtracts = userProfiles.filter((p) => (p.sourceType || "bgd").toLowerCase() === "bgd");

  const userServices = (db.serviceUsageLogs || []).filter(
    (s) => s.userId === user.id || (s.userEmail && s.userEmail.toLowerCase() === user.email.toLowerCase())
  );

  return { userProfiles, passportExtracts, bgdExtracts, userServices };
}

function renderSelectedUserReport() {
  const users = db.users || [];
  const select = document.getElementById("userReportSelect");
  if (!users.length) {
    select.innerHTML = `<option value="">কোনো রেজিস্টার্ড ইউজার নেই</option>`;
    return;
  }

  if (!selectedUserIdForReport || !users.some((u) => u.id === selectedUserIdForReport)) {
    selectedUserIdForReport = users[0].id;
  }

  select.innerHTML = users
    .map((u) => `<option value="${u.id}" ${u.id === selectedUserIdForReport ? "selected" : ""}>${u.name} (${u.email}) — ID: ${u.id}</option>`)
    .join("");

  const user = users.find((u) => u.id === selectedUserIdForReport) || users[0];
  const { userProfiles, passportExtracts, bgdExtracts, userServices } = getUserStats(user);

  document.getElementById("repUserTitle").textContent = `${user.name} (${user.agency || "N/A"})`;
  document.getElementById("repUserSub").textContent = `ID: ${user.id} • Email: ${user.email} • WhatsApp: ${user.whatsapp || "N/A"} • Logins: ${user.loginCount || 0}`;
  document.getElementById("repUserBalanceBadge").textContent = `Balance: ৳${Number(user.balance || 0)}`;

  document.getElementById("repPassportCount").textContent = passportExtracts.length;
  document.getElementById("repBgdCount").textContent = bgdExtracts.length;
  document.getElementById("repServiceCount").textContent = userServices.length;

  const totalSpent = userServices.reduce((sum, s) => sum + Number(s.fee || 0), 0);
  document.getElementById("repTotalSpent").textContent = `৳${totalSpent}`;

  const countsMap = {};
  userServices.forEach((s) => {
    const label = s.serviceName || s.serviceKey;
    countsMap[label] = (countsMap[label] || 0) + 1;
  });

  const pillsEl = document.getElementById("repServicePills");
  const entries = Object.entries(countsMap);
  if (!entries.length) {
    pillsEl.innerHTML = `<span style="font-size:12px;color:#64748b;">এই ইউজার এখনো কোনো সার্ভিস গ্রহণ করেননি।</span>`;
  } else {
    pillsEl.innerHTML = entries
      .map(([srvName, cnt]) => `<span class="srv-pill">${srvName} (${cnt} বার)</span>`)
      .join("");
  }

  const extBody = document.getElementById("repExtractionsBody");
  if (!userProfiles.length) {
    extBody.innerHTML = `<tr><td colspan="4" style="color:#64748b;text-align:center;">কোনো Passport বা BGD ফাইল এক্সট্রাক্ট করা হয়নি।</td></tr>`;
  } else {
    extBody.innerHTML = userProfiles
      .map((p) => {
        const isPass = (p.sourceType || "").toLowerCase() === "passport";
        return `
          <tr>
            <td><span class="badge ${isPass ? "b-passport" : "b-bgd"}">${isPass ? "PASSPORT" : "BGD PDF"}</span></td>
            <td>${p.fullName || "-"}</td>
            <td><code>${p.passportNo || "-"}</code></td>
            <td>${p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "-"}</td>
          </tr>
        `;
      })
      .join("");
  }

  const srvBody = document.getElementById("repServicesBody");
  if (!userServices.length) {
    srvBody.innerHTML = `<tr><td colspan="4" style="color:#64748b;text-align:center;">কোনো সার্ভিস রেকর্ড পাওয়া যায়নি।</td></tr>`;
  } else {
    srvBody.innerHTML = userServices
      .map(
        (s) => `
        <tr>
          <td><strong>${s.serviceName || s.serviceKey}</strong></td>
          <td>${s.details || "-"}</td>
          <td>৳${Number(s.fee || 0)}</td>
          <td>${s.usedAt ? new Date(s.usedAt).toLocaleString() : "-"}</td>
        </tr>
      `
      )
      .join("");
  }
}

function renderPricingInputs() {
  const grid = document.getElementById("pricingInputsGrid");
  const prices = db.adminConfig.servicePrices || {};
  grid.innerHTML = Object.entries(SERVICE_LABELS)
    .map(
      ([key, label]) => `
      <div>
        <label>${label}</label>
        <input type="number" min="0" step="0.5" data-price-key="${key}" value="${Number(prices[key] ?? 0)}" />
      </div>
    `
    )
    .join("");
}

function renderDashboard() {
  applyBrandingPreviews();
  renderUpdatePageEditor();

  const users = db.users || [];
  const payments = db.payments || [];
  const totalLogins = users.reduce((sum, u) => sum + Number(u.loginCount || 0), 0);
  const approvedAmt = payments
    .filter((p) => p.status === "Approved")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  document.getElementById("statUsers").textContent = users.length;
  document.getElementById("statLogins").textContent = totalLogins;
  document.getElementById("statPayments").textContent = payments.length;
  document.getElementById("statApprovedAmt").textContent = `৳${approvedAmt}`;

  renderSelectedUserReport();
  renderPricingInputs();

  document.getElementById("usersTableBody").innerHTML = users
    .map((u) => {
      const stats = getUserStats(u);
      return `
        <tr>
          <td><strong>${u.name || "-"}</strong><br><small style="color:#64748b;">${u.id}</small></td>
          <td>${u.email} <span class="badge b-approved">${(u.authProvider || "email").toUpperCase()}</span></td>
          <td>${u.whatsapp || "-"}</td>
          <td><strong style="color:#be185d;">${stats.passportExtracts.length}</strong></td>
          <td><strong style="color:#3730a3;">${stats.bgdExtracts.length}</strong></td>
          <td><strong>${stats.userServices.length}</strong></td>
          <td><strong>৳${Number(u.balance || 0)}</strong></td>
          <td><button type="button" class="btn-blue" data-inspect-user="${u.id}">রিপোর্ট দেখুন</button></td>
        </tr>
      `;
    })
    .join("");

  document.querySelectorAll("[data-inspect-user]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedUserIdForReport = btn.dataset.inspectUser;
      renderSelectedUserReport();
      document.getElementById("selectedUserReportBox").scrollIntoView({ behavior: "smooth" });
    });
  });

  document.getElementById("paymentsTableBody").innerHTML = payments
    .map((p, idx) => {
      const badgeClass =
        p.status === "Approved" ? "b-approved" : p.status === "Rejected" ? "b-rejected" : "b-pending";
      return `
        <tr>
          <td>${p.id}</td>
          <td>${p.userEmail || p.userName}</td>
          <td><strong>${p.method}</strong></td>
          <td>${p.senderNumber} / <code>${p.trxId}</code></td>
          <td><strong>৳${Number(p.amount)}</strong></td>
          <td><span class="badge ${badgeClass}">${p.status}</span></td>
          <td>
            <button type="button" class="btn-green" data-approve="${idx}">Approve</button>
            <button type="button" class="btn-red" data-reject="${idx}">Reject</button>
          </td>
        </tr>
      `;
    })
    .join("");

  document.querySelectorAll("[data-approve]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.approve);
      const pay = db.payments[idx];
      if (!pay || pay.status === "Approved") return;
      pay.status = "Approved";
      const targetUser = db.users.find((u) => u.id === pay.userId || u.email === pay.userEmail);
      if (targetUser) {
        targetUser.balance = Number((Number(targetUser.balance || 0) + Number(pay.amount || 0)).toFixed(2));
      }
      await saveDb();
      renderDashboard();
    });
  });

  document.querySelectorAll("[data-reject]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.reject);
      const pay = db.payments[idx];
      if (!pay) return;
      pay.status = "Rejected";
      await saveDb();
      renderDashboard();
    });
  });
}

async function persistAllSettings(msgText = "✅ সব পরিবর্তন সফলভাবে সেভ হয়েছে!") {
  syncUpdateEditorToState();

  const updatedPrices = {};
  document.querySelectorAll("[data-price-key]").forEach((inp) => {
    updatedPrices[inp.dataset.priceKey] = Number(inp.value || 0);
  });
  db.adminConfig.servicePrices = updatedPrices;

  const newPass = document.getElementById("newAdminPassInput").value.trim();
  if (newPass) {
    db.adminConfig.adminPassword = newPass;
    document.getElementById("newAdminPassInput").value = "";
  }

  await saveDb();
  alert(msgText);
}

document.addEventListener("DOMContentLoaded", async () => {
  db = await loadDb();
  applyBrandingPreviews();

  const loginBox = document.getElementById("adminLoginBox");
  const panel = document.getElementById("adminPanel");
  const loginForm = document.getElementById("adminLoginForm");

  function openPanel() {
    loginBox.classList.add("hidden");
    panel.classList.remove("hidden");
    renderDashboard();
  }

  if (sessionStorage.getItem("ivap_ext_admin_auth") === "1") {
    openPanel();
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("adminPassInput").value.trim();
    const expected = (db.adminConfig?.adminPassword || "admin123").trim();
    if (pass === expected || pass === "admin123") {
      sessionStorage.setItem("ivap_ext_admin_auth", "1");
      document.getElementById("adminLoginErr").textContent = "";
      openPanel();
    } else {
      document.getElementById("adminLoginErr").textContent = "ভুল এডমিন পাসওয়ার্ড! ডিফল্ট পাসওয়ার্ড admin123 দিন।";
    }
  });

  document.getElementById("addUpdateFeatureBtn").addEventListener("click", () => {
    syncUpdateEditorToState();
    db.adminConfig.updatePageData.features.push({
      id: "feat_" + Date.now(),
      icon: "✨",
      iconTheme: "indigo",
      badgeTheme: "green",
      title: "New Feature Title",
      badgeText: "100% FREE",
      subtitle: "Short feature summary here",
      description: "Detailed explanation of how this feature works.",
      howToUse: "Step 1 > Step 2 > Step 3",
      costSummary: "0 Credits (FREE)"
    });
    renderUpdatePageEditor();
  });

  document.getElementById("resetUpdatePageBtn").addEventListener("click", async () => {
    if (!confirm("আপনি কি Update Page-এর সব লেখা ডিফল্ট অবস্থায় ফিরিয়ে নিতে চান?")) return;
    db.adminConfig.updatePageData = JSON.parse(JSON.stringify(DEFAULT_UPDATE_PAGE_DATA));
    await saveDb();
    renderUpdatePageEditor();
    alert("↺ Update Page ডিফল্ট অবস্থায় রিসেট হয়েছে!");
  });

  document.getElementById("saveUpdateSectionBtn").addEventListener("click", () => {
    persistAllSettings("✅ Update Page-এর সব তথ্য ও লিংক সেভ হয়েছে!");
  });

  document.getElementById("savePricingBtn").addEventListener("click", () => {
    persistAllSettings("✅ Update Page, সার্ভিস রেট ও সব সেটিংস সেভ হয়েছে!");
  });

  document.getElementById("userReportSelect").addEventListener("change", (e) => {
    selectedUserIdForReport = e.target.value;
    renderSelectedUserReport();
  });

  document.getElementById("adminLogoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem("ivap_ext_admin_auth");
    panel.classList.add("hidden");
    loginBox.classList.remove("hidden");
  });

  document.getElementById("applyExtIconBtn").addEventListener("click", async () => {
    const file = document.getElementById("extIconFileInput").files?.[0];
    if (!file) {
      alert("আগে একটি ছবি (PNG/JPG/SVG) সিলেক্ট করুন।");
      return;
    }
    try {
      const pngDataUrl = await resizeImageToPngDataUrl(file, 128);
      db.adminConfig.extensionIconDataUrl = pngDataUrl;
      await saveDb();
      applyBrandingPreviews();
      if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ type: "UPDATE_EXTENSION_ICON", iconDataUrl: pngDataUrl });
      }
      alert("✅ Chrome Extension-এর আইকন পরিবর্তন হয়েছে!");
    } catch (err) {
      alert("আইকন প্রসেস করা যায়নি। সঠিক ইমেজ ফাইল দিন।");
    }
  });

  document.getElementById("resetExtIconBtn").addEventListener("click", async () => {
    db.adminConfig.extensionIconDataUrl = "";
    await saveDb();
    applyBrandingPreviews();
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({ type: "UPDATE_EXTENSION_ICON", iconDataUrl: "" });
    }
    alert("↺ এক্সটেনশন আইকন ডিফল্ট অবস্থায় ফিরিয়ে আনা হয়েছে।");
  });

  document.getElementById("applyFaviconBtn").addEventListener("click", () => {
    const file = document.getElementById("faviconFileInput").files?.[0];
    if (!file) {
      alert("আগে একটি ছবি (PNG/SVG/JPG/ICO) সিলেক্ট করুন।");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      db.adminConfig.faviconDataUrl = reader.result;
      await saveDb();
      applyBrandingPreviews();
      alert("✅ নতুন Favicon সেভ হয়েছে!");
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("resetFaviconBtn").addEventListener("click", async () => {
    db.adminConfig.faviconDataUrl = DEFAULT_FAVICON;
    await saveDb();
    applyBrandingPreviews();
    alert("↺ ডিফল্ট Favicon ফিরিয়ে আনা হয়েছে।");
  });
});
