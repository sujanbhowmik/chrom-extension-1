const DB_KEY = "ivap_db";
const DEFAULT_FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%232563eb'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Ctext x='32' y='41' text-anchor='middle' fill='%23ffffff' font-family='Arial, sans-serif' font-size='21' font-weight='800'%3EVA%3C/text%3E%3C/svg%3E";

const SERVICE_NAMES = {
  bgdExtract: "BGD PDF Extract",
  passportExtract50: "Passport Extract (50% OFF)",
  coverLetter: "Cover Letter",
  nocLetter: "NOC Letter",
  undertaking: "Undertaking (Visa & Medical)",
  statusCheck: "Status Check",
  resumeApp: "Resume Application",
  bgdDownload: "BGD Download",
  eArrival: "E Arrival",
  airSuvidha: "Air Suvidha",
  travelTax: "Travel Tax",
  portTax: "Port Tax"
};

let db = null;
let currentMode = "bgd";
let selectedProfileId = null;
let showHiddenProfiles = false;

function hasChromeStorage() {
  return typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
}

async function getDb() {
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
      sessionUserId: null,
      adminConfig: {
        adminPassword: "admin123",
        faviconDataUrl: DEFAULT_FAVICON,
        extensionIconDataUrl: "",
        autoOpenUpdatePage: true,
        servicePrices: {
          bgdExtract: 2,
          passportExtract50: 2,
          coverLetter: 1,
          nocLetter: 2,
          undertaking: 1,
          statusCheck: 0,
          resumeApp: 0,
          bgdDownload: 0,
          eArrival: 0,
          airSuvidha: 0,
          travelTax: 0,
          portTax: 0
        },
        popupAndCaptcha: { autoCaptcha: true, blockPopups: true }
      },
      payments: [],
      profiles: [],
      tempIds: [{ id: "TEMP-VISA-901", applicant: "Sample Applicant", portal: "Global Visa", createdAt: "2026-12-10" }],
      serviceUsageLogs: [],
      activityLogs: []
    };
  }

  if (!loaded.adminConfig) loaded.adminConfig = {};
  if (!loaded.adminConfig.adminPassword) loaded.adminConfig.adminPassword = "admin123";
  if (!loaded.adminConfig.faviconDataUrl) loaded.adminConfig.faviconDataUrl = DEFAULT_FAVICON;
  if (typeof loaded.adminConfig.extensionIconDataUrl !== "string") loaded.adminConfig.extensionIconDataUrl = "";
  if (!Array.isArray(loaded.serviceUsageLogs)) loaded.serviceUsageLogs = [];
  if (!Array.isArray(loaded.profiles)) loaded.profiles = [];
  if (!Array.isArray(loaded.users)) loaded.users = [];

  return loaded;
}

async function saveDb() {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [DB_KEY]: db });
  } else {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }
}

function getCurrentUser() {
  return db.users.find((u) => u.id === db.sessionUserId) || null;
}

function applyBrandingFavicon() {
  const favUrl = db?.adminConfig?.faviconDataUrl || DEFAULT_FAVICON;
  const headerUrl = db?.adminConfig?.extensionIconDataUrl || favUrl;
  const linkEl = document.getElementById("dynamicFavicon");
  const imgEl = document.getElementById("headerBrandIcon");
  if (linkEl) linkEl.href = favUrl;
  if (imgEl) imgEl.src = headerUrl;
}

function showToast(text) {
  const el = document.getElementById("statusToast");
  if (!el) return;
  el.textContent = text;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 3500);
}

function logActivity(action) {
  const user = getCurrentUser();
  db.activityLogs.unshift({
    id: "ACT-" + Date.now(),
    user: user ? user.email : "Guest",
    action,
    time: new Date().toLocaleString()
  });
  db.activityLogs = db.activityLogs.slice(0, 100);
}

function recordServiceUsage(user, serviceKey, fee, details = "") {
  if (!user) return;
  db.serviceUsageLogs.unshift({
    id: "SRV-" + Date.now() + "-" + Math.floor(Math.random() * 999),
    userId: user.id,
    userEmail: user.email,
    userName: user.name,
    serviceKey,
    serviceName: SERVICE_NAMES[serviceKey] || serviceKey,
    fee: Number(fee || 0),
    details,
    usedAt: new Date().toISOString()
  });
}

function renderAppState() {
  applyBrandingFavicon();
  const user = getCurrentUser();
  const loginView = document.getElementById("loginView");
  const mainAppView = document.getElementById("mainAppView");

  if (!user) {
    loginView.classList.remove("hidden");
    mainAppView.classList.add("hidden");
    return;
  }

  loginView.classList.add("hidden");
  mainAppView.classList.remove("hidden");

  const agencyName = user.agency || "Raindrop Tours and Travels";
  const parts = agencyName.split(" ");
  document.getElementById("userAgency").textContent = parts[0] || "Raindrop";
  document.getElementById("userAgencySub").textContent = parts.slice(1).join(" ") || "Tours and Travels";
  document.getElementById("userBalancePill").textContent = `৳${Number(user.balance || 0)}`;

  const waSummary = document.getElementById("waStatusSummary");
  if (user.whatsapp && user.waOptIn !== false) {
    waSummary.textContent = `Active: ${user.whatsapp} (Auto-Update ON)`;
  } else if (user.whatsapp) {
    waSummary.textContent = `Saved: ${user.whatsapp} (Auto-Update OFF)`;
  } else {
    waSummary.textContent = "নতুন ভার্সন আপডেট পেতে WhatsApp নম্বর যুক্ত করুন";
  }

  updateExtractButtonLabel();
  renderProfiles();
  renderTempIds();
}

function updateExtractButtonLabel() {
  const prices = db.adminConfig?.servicePrices || {};
  const cost = currentMode === "bgd" ? Number(prices.bgdExtract ?? 2) : Number(prices.passportExtract50 ?? 2);
  document.getElementById("extractCostLabel").textContent = `${cost} Credits`;
  document.getElementById("uploadSectionTitle").textContent =
    currentMode === "bgd"
      ? "1. Upload Application PDF (BGD)"
      : "1. Upload Passport & Photo (50% OFF)";
}

function renderProfiles() {
  const container = document.getElementById("profileListContainer");
  const query = (document.getElementById("profileSearchInput").value || "").trim().toLowerCase();
  const user = getCurrentUser();
  if (!user) return;

  const list = db.profiles.filter((p) => {
    if (p.ownerEmail !== user.email && p.ownerUserId !== user.id) return false;
    if (!showHiddenProfiles && p.hidden) return false;
    if (!query) return true;
    return (
      (p.fullName || "").toLowerCase().includes(query) ||
      (p.passportNo || "").toLowerCase().includes(query)
    );
  });

  if (!list.length) {
    container.className = "profile-empty";
    container.textContent = "No profiles found.";
    return;
  }

  container.className = "";
  container.innerHTML = list
    .map((p) => {
      const activeClass = p.id === selectedProfileId ? "selected" : "";
      return `
        <div class="profile-item ${activeClass}">
          <div class="profile-meta">
            <strong>${p.fullName || "Unnamed Applicant"}</strong>
            <span>Passport: ${p.passportNo || "N/A"} • ${(p.sourceType || "bgd").toUpperCase()}</span>
          </div>
          <button type="button" class="btn-mini-select" data-select-pid="${p.id}">Select</button>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("[data-select-pid]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedProfileId = btn.dataset.selectPid;
      const prof = db.profiles.find((x) => x.id === selectedProfileId);
      if (prof) {
        document.getElementById("inpFullName").value = prof.fullName || "";
        document.getElementById("inpPassportNo").value = prof.passportNo || "";
        document.getElementById("inpDob").value = prof.dob || "";
        document.getElementById("inpPhone").value = prof.phone || "";
        document.getElementById("inpHospitalRef").value = prof.hospitalRef || "";
      }
      renderProfiles();
      showToast(`প্রোফাইল সিলেক্ট করা হয়েছে: ${prof?.fullName || ""}`);
    });
  });
}

function renderTempIds() {
  const el = document.getElementById("tempIdsList");
  if (!el) return;
  if (!db.tempIds.length) {
    el.innerHTML = `<div class="profile-empty">No Temporary IDs saved.</div>`;
    return;
  }
  el.innerHTML = db.tempIds
    .map((t) => `<div class="temp-chip"><strong>${t.id}</strong><span>${t.applicant}</span></div>`)
    .join("");
}

function getSelectedProfile() {
  if (selectedProfileId) {
    const found = db.profiles.find((p) => p.id === selectedProfileId);
    if (found) return found;
  }
  const fullName = document.getElementById("inpFullName").value.trim();
  const passportNo = document.getElementById("inpPassportNo").value.trim();
  if (!fullName && !passportNo) return null;
  return {
    fullName,
    passportNo,
    dob: document.getElementById("inpDob").value.trim(),
    phone: document.getElementById("inpPhone").value.trim(),
    hospitalRef: document.getElementById("inpHospitalRef").value.trim()
  };
}

async function loginOrAutoRegisterGmail(email, name, whatsapp) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) return false;

  let user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
  let isNew = false;

  if (!user) {
    isNew = true;
    user = {
      id: "usr_gmail_" + Date.now(),
      name: name || cleanEmail.split("@")[0],
      email: cleanEmail,
      whatsapp: whatsapp || "",
      waOptIn: true,
      password: "",
      agency: name || "Raindrop Tours and Travels",
      authProvider: "gmail",
      balance: 0,
      loginCount: 1,
      lastLogin: new Date().toISOString()
    };
    db.users.push(user);
    logActivity(`Auto-Registered & Logged In via Gmail: ${cleanEmail}`);
  } else {
    user.loginCount = Number(user.loginCount || 0) + 1;
    user.lastLogin = new Date().toISOString();
    user.authProvider = "gmail";
    if (whatsapp) user.whatsapp = whatsapp;
    logActivity(`Gmail User Logged In: ${cleanEmail}`);
  }

  db.sessionUserId = user.id;
  await saveDb();
  renderAppState();
  return { user, isNew };
}

document.addEventListener("DOMContentLoaded", async () => {
  db = await getDb();
  renderAppState();

  document.getElementById("closeBtn").addEventListener("click", () => window.close());

  document.getElementById("gmailLoginBtn").addEventListener("click", () => {
    const typedEmail = (document.getElementById("loginEmail").value || "").trim().toLowerCase();
    if (typedEmail.endsWith("@gmail.com")) {
      loginOrAutoRegisterGmail(typedEmail, typedEmail.split("@")[0], "").then((res) => {
        if (res) {
          showToast(
            res.isNew
              ? `🎉 নতুন Gmail অ্যাকাউন্ট তৈরি ও লগিন হয়েছে (${typedEmail})!`
              : `✅ Gmail (${typedEmail}) দিয়ে লগিন সম্পন্ন হয়েছে!`
          );
        }
      });
      return;
    }

    if (typeof chrome !== "undefined" && chrome.identity && chrome.identity.getProfileUserInfo) {
      chrome.identity.getProfileUserInfo({ accountStatus: "ANY" }, async (info) => {
        if (info && info.email) {
          const res = await loginOrAutoRegisterGmail(info.email, info.email.split("@")[0], "");
          if (res) {
            showToast(
              res.isNew
                ? `🎉 নতুন Gmail অ্যাকাউন্ট তৈরি ও লগিন হয়েছে (${info.email})!`
                : `✅ Gmail (${info.email}) দিয়ে লগিন সম্পন্ন হয়েছে!`
            );
          }
        } else {
          document.getElementById("gmailModal").classList.remove("hidden");
          document.getElementById("gmailQuickAddress").focus();
        }
      });
    } else {
      document.getElementById("gmailModal").classList.remove("hidden");
      document.getElementById("gmailQuickAddress").focus();
    }
  });

  document.getElementById("gmailQuickForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("gmailQuickAddress").value.trim();
    const name = document.getElementById("gmailQuickName").value.trim();
    const wa = document.getElementById("gmailQuickWa").value.trim();
    const res = await loginOrAutoRegisterGmail(email, name, wa);
    document.getElementById("gmailModal").classList.add("hidden");
    if (res) {
      showToast(
        res.isNew
          ? `🎉 নতুন Gmail অ্যাকাউন্ট তৈরি ও লগিন হয়েছে (${email})!`
          : `✅ Gmail (${email}) দিয়ে লগিন সম্পন্ন হয়েছে!`
      );
    }
  });

  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const authMsg = document.getElementById("authMessage");

  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");
    authMsg.classList.add("hidden");
  });

  tabRegister.addEventListener("click", () => {
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
    authMsg.classList.add("hidden");
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    const existingUser = db.users.find((u) => u.email.toLowerCase() === email);

    if (email.endsWith("@gmail.com")) {
      if (!existingUser) {
        const res = await loginOrAutoRegisterGmail(email, email.split("@")[0], "");
        if (res) {
          showToast(`🎉 নতুন Gmail অ্যাকাউন্ট অটো-রেজিস্টার ও লগিন হয়েছে (${email})!`);
        }
        return;
      }
      if (existingUser.authProvider === "gmail" || !existingUser.password || existingUser.password === password) {
        existingUser.loginCount = Number(existingUser.loginCount || 0) + 1;
        existingUser.lastLogin = new Date().toISOString();
        db.sessionUserId = existingUser.id;
        logActivity(`Gmail User Logged In: ${email}`);
        await saveDb();
        renderAppState();
        showToast(`✅ Gmail (${email}) দিয়ে লগিন সম্পন্ন হয়েছে!`);
        return;
      }
    }

    if (!existingUser || existingUser.password !== password) {
      authMsg.textContent = "ভুল ইমেইল বা পাসওয়ার্ড! (Gmail দিয়ে অটো-লগিন করতে @gmail.com লিখুন)";
      authMsg.classList.remove("hidden");
      return;
    }

    existingUser.loginCount = Number(existingUser.loginCount || 0) + 1;
    existingUser.lastLogin = new Date().toISOString();
    db.sessionUserId = existingUser.id;
    logActivity("User Logged In");
    await saveDb();
    renderAppState();
  });

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const agency = document.getElementById("regAgency").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const whatsapp = document.getElementById("regWhatsapp").value.trim();
    const waOptIn = document.getElementById("regWaOptIn").checked;
    const password = document.getElementById("regPassword").value;

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      authMsg.textContent = "এই ইমেইলে আগেই অ্যাকাউন্ট রয়েছে।";
      authMsg.classList.remove("hidden");
      return;
    }

    const newUser = {
      id: "usr_" + Date.now(),
      name,
      email,
      whatsapp,
      waOptIn,
      password,
      agency: agency || "Raindrop Tours and Travels",
      authProvider: email.endsWith("@gmail.com") ? "gmail" : "email",
      balance: 0,
      loginCount: 1,
      lastLogin: new Date().toISOString()
    };
    db.users.push(newUser);
    db.sessionUserId = newUser.id;
    logActivity("New User Registered & Logged In");
    await saveDb();
    renderAppState();
  });

  document.getElementById("logoutUserBtn").addEventListener("click", async () => {
    logActivity("User Logged Out");
    db.sessionUserId = null;
    await saveDb();
    renderAppState();
  });

  function openWaModal() {
    const user = getCurrentUser();
    if (!user) return;
    document.getElementById("waNumberInput").value = user.whatsapp || "";
    document.getElementById("waOptInCheckbox").checked = user.waOptIn !== false;
    document.getElementById("waUpdateModal").classList.remove("hidden");
  }

  document.getElementById("openWaSettingsBtn").addEventListener("click", openWaModal);
  document.getElementById("editWaQuickBtn").addEventListener("click", openWaModal);

  document.getElementById("waSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    user.whatsapp = document.getElementById("waNumberInput").value.trim();
    user.waOptIn = document.getElementById("waOptInCheckbox").checked;
    logActivity(`Updated WhatsApp auto-update number: ${user.whatsapp}`);
    await saveDb();
    renderAppState();
    document.getElementById("waUpdateModal").classList.add("hidden");
    showToast("📲 WhatsApp নম্বর ও অটো-আপডেট সেটিংস সেভ হয়েছে!");
  });

  document.getElementById("modeBgdBtn").addEventListener("click", () => {
    currentMode = "bgd";
    document.getElementById("modeBgdBtn").classList.add("active");
    document.getElementById("modePassportBtn").classList.remove("active");
    updateExtractButtonLabel();
  });

  document.getElementById("modePassportBtn").addEventListener("click", () => {
    currentMode = "passport";
    document.getElementById("modePassportBtn").classList.add("active");
    document.getElementById("modeBgdBtn").classList.remove("active");
    updateExtractButtonLabel();
  });

  document.getElementById("extractBtn").addEventListener("click", async () => {
    const user = getCurrentUser();
    if (!user) return;

    const prices = db.adminConfig?.servicePrices || {};
    const serviceKey = currentMode === "bgd" ? "bgdExtract" : "passportExtract50";
    const cost = Number(prices[serviceKey] ?? 2);

    if (Number(user.balance || 0) < cost) {
      showToast(`পর্যাপ্ত ব্যালেন্স নেই! প্রয়োজন ৳${cost}, বর্তমান ব্যালেন্স ৳${user.balance || 0}। Add ৳ ক্লিক করুন।`);
      return;
    }

    const docFile = document.getElementById("docFileInput").files?.[0];
    const photoFile = document.getElementById("photoFileInput").files?.[0];
    const extraFile = document.getElementById("extraFileInput").files?.[0];

    let fullName = document.getElementById("inpFullName").value.trim();
    let passportNo = document.getElementById("inpPassportNo").value.trim().toUpperCase();

    if (!fullName && docFile) {
      fullName = docFile.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
    }
    if (!fullName) fullName = "Applicant " + (db.profiles.length + 1);
    if (!passportNo) passportNo = "A" + Math.floor(10000000 + Math.random() * 89999999);

    user.balance = Number((Number(user.balance || 0) - cost).toFixed(2));

    const newProfile = {
      id: "prof_" + Date.now(),
      ownerUserId: user.id,
      ownerEmail: user.email,
      sourceType: currentMode,
      fullName,
      passportNo,
      dob: document.getElementById("inpDob").value.trim(),
      phone: document.getElementById("inpPhone").value.trim(),
      hospitalRef: document.getElementById("inpHospitalRef").value.trim(),
      feeCharged: cost,
      files: {
        mainDoc: docFile?.name || null,
        photo: photoFile?.name || null,
        extraDoc: extraFile?.name || null
      },
      hidden: false,
      createdAt: new Date().toISOString()
    };

    db.profiles.unshift(newProfile);
    selectedProfileId = newProfile.id;
    recordServiceUsage(user, serviceKey, cost, `${fullName} (${passportNo})`);
    logActivity(`Extracted ${currentMode.toUpperCase()} profile for ${fullName} (৳${cost})`);
    await saveDb();
    renderAppState();
    showToast(`✅ প্রোফাইল তৈরি হয়েছে (${fullName}) • ৳${cost} কেটে নেওয়া হয়েছে।`);
  });

  document.getElementById("autofillPortalBtn").addEventListener("click", async () => {
    const profile = getSelectedProfile();
    if (!profile) {
      showToast("আগে প্রোফাইল সিলেক্ট করুন বা তথ্য লিখুন।");
      return;
    }

    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage(
        {
          type: "AUTOFILL_ACTIVE_TAB",
          profile,
          options: db.adminConfig?.popupAndCaptcha || {}
        },
        async (res) => {
          if (res?.ok) {
            logActivity(`Autofilled ${res.filledCount || 0} fields on ${res.url || "visa portal"}`);
            await saveDb();
            showToast(`⚡ ভিসা ফর্ম ফিল সম্পন্ন হয়েছে (${res.filledCount || 0} টি ফিল্ড)।`);
          } else {
            showToast(res?.error || "ফর্ম ফিল করা যায়নি।");
          }
        }
      );
    } else {
      showToast("এক্সটেনশন মোডে যেকোনো দেশের ভিসা ফর্ম ওপেন করে Autofill চাপুন।");
    }
  });

  document.getElementById("exportProfilesBtn").addEventListener("click", () => {
    const user = getCurrentUser();
    const userProfiles = db.profiles.filter((p) => !user || p.ownerEmail === user.email || p.ownerUserId === user.id);
    const payload = {
      exportedAt: new Date().toISOString(),
      profiles: userProfiles,
      tempIds: db.tempIds
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "visa-profiles-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast(`⬇ ${userProfiles.length} টি প্রোফাইল এক্সপোর্ট হয়েছে।`);
  });

  const importInput = document.getElementById("importJsonInput");
  document.getElementById("importProfilesBtn").addEventListener("click", () => {
    importInput.click();
  });

  importInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const user = getCurrentUser();
    if (!user) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedList = Array.isArray(parsed) ? parsed : Array.isArray(parsed.profiles) ? parsed.profiles : [];

      if (!importedList.length) {
        showToast("ফাইলে কোনো বৈধ প্রোফাইল পাওয়া যায়নি।");
        return;
      }

      let added = 0;
      importedList.forEach((item) => {
        const cleanItem = {
          ...item,
          id: "prof_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          ownerUserId: user.id,
          ownerEmail: user.email,
          sourceType: item.sourceType || "bgd",
          hidden: false,
          createdAt: item.createdAt || new Date().toISOString()
        };
        db.profiles.unshift(cleanItem);
        added++;
      });

      if (Array.isArray(parsed.tempIds)) {
        parsed.tempIds.forEach((tid) => {
          if (tid?.id && !db.tempIds.some((x) => x.id === tid.id)) {
            db.tempIds.unshift(tid);
          }
        });
      }

      logActivity(`Imported ${added} profiles from JSON`);
      await saveDb();
      renderAppState();
      showToast(`⬆ ${added} টি প্রোফাইল সফলভাবে ইমপোর্ট হয়েছে।`);
    } catch (err) {
      showToast("ভুল JSON ফাইল! সঠিক ব্যাকআপ ফাইল সিলেক্ট করুন।");
    } finally {
      importInput.value = "";
    }
  });

  document.getElementById("openSidePanelBtn").addEventListener("click", () => {
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({ type: "OPEN_SIDE_PANEL" }, (res) => {
        if (res?.ok) {
          window.close();
        } else {
          showToast(res?.error || "Side Panel খোলা যায়নি।");
        }
      });
    } else {
      showToast("Chrome Extension পপআপ থেকে Side Panel ওপেন করুন।");
    }
  });

  document.getElementById("profileSearchInput").addEventListener("input", renderProfiles);
  document.getElementById("toggleHiddenProfilesBtn").addEventListener("click", () => {
    showHiddenProfiles = !showHiddenProfiles;
    document.getElementById("toggleHiddenProfilesBtn").textContent = showHiddenProfiles ? "Hide Hidden" : "Show Hidden";
    renderProfiles();
  });

  document.getElementById("openAdditionalServicesBtn").addEventListener("click", () => {
    document.getElementById("additionalServicesModal").classList.remove("hidden");
  });

  document.getElementById("openAddBalanceBtn").addEventListener("click", () => {
    document.getElementById("addBalanceModal").classList.remove("hidden");
  });

  document.getElementById("openCaptchaModalBtn").addEventListener("click", () => {
    const cfg = db.adminConfig?.popupAndCaptcha || {};
    document.getElementById("chkAutoCaptcha").checked = cfg.autoCaptcha !== false;
    document.getElementById("chkBlockPopups").checked = cfg.blockPopups !== false;
    document.getElementById("captchaModal").classList.remove("hidden");
  });

  document.getElementById("openTempIdsModalBtn").addEventListener("click", () => {
    renderTempIds();
    document.getElementById("tempIdsModal").classList.remove("hidden");
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.closeModal;
      document.getElementById(id).classList.add("hidden");
    });
  });

  document.querySelectorAll("[data-service]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const user = getCurrentUser();
      if (!user) return;
      const srvKey = btn.dataset.service;
      const fee = Number(db.adminConfig?.servicePrices?.[srvKey] ?? 0);

      if (fee > 0 && Number(user.balance || 0) < fee) {
        showToast(`"${btn.textContent.trim()}" সার্ভিসের জন্য ৳${fee} প্রয়োজন। Add ৳ থেকে ব্যালেন্স যুক্ত করুন।`);
        return;
      }

      if (fee > 0) {
        user.balance = Number((Number(user.balance || 0) - fee).toFixed(2));
      }

      const prof = getSelectedProfile();
      recordServiceUsage(user, srvKey, fee, prof ? `${prof.fullName} (${prof.passportNo})` : "Direct Portal/Document Action");
      logActivity(`Used service: ${srvKey} (Fee: ৳${fee})`);
      await saveDb();
      renderAppState();
      document.getElementById("additionalServicesModal").classList.add("hidden");
      showToast(`✅ ${btn.textContent.trim()} চালু হয়েছে ${fee > 0 ? `(৳${fee} চার্জ)` : "(FREE)"}`);
    });
  });

  document.getElementById("paymentSubmitForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;

    const amount = Number(document.getElementById("payAmount").value || 0);
    const method = document.getElementById("payMethod").value;
    const senderNumber = document.getElementById("paySender").value.trim();
    const trxId = document.getElementById("payTrxId").value.trim();

    if (amount <= 0 || !senderNumber || !trxId) return;

    db.payments.unshift({
      id: "PAY-" + Math.floor(1000 + Math.random() * 9000),
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      method,
      senderNumber,
      trxId,
      amount,
      status: "Pending",
      createdAt: new Date().toLocaleString()
    });

    logActivity(`Submitted ৳${amount} payment via ${method} (${trxId})`);
    await saveDb();
    document.getElementById("paymentSubmitForm").reset();
    document.getElementById("addBalanceModal").classList.add("hidden");
    showToast("📩 পেমেন্ট রিকোয়েস্ট পাঠানো হয়েছে। এডমিন অনুমোদন করলে ব্যালেন্স যুক্ত হবে।");
  });

  document.getElementById("saveCaptchaSettingsBtn").addEventListener("click", async () => {
    db.adminConfig.popupAndCaptcha = {
      autoCaptcha: document.getElementById("chkAutoCaptcha").checked,
      blockPopups: document.getElementById("chkBlockPopups").checked
    };
    await saveDb();
    document.getElementById("captchaModal").classList.add("hidden");
    showToast("🛡️ Captcha & Popup সেটিংস সেভ হয়েছে।");
  });

  document.getElementById("addTempIdBtn").addEventListener("click", async () => {
    const val = document.getElementById("newTempIdInput").value.trim();
    if (!val) return;
    const prof = getSelectedProfile();
    db.tempIds.unshift({
      id: val,
      applicant: prof?.fullName || "Quick Applicant",
      portal: "Global Visa",
      createdAt: new Date().toLocaleDateString()
    });
    document.getElementById("newTempIdInput").value = "";
    await saveDb();
    renderTempIds();
  });
});
