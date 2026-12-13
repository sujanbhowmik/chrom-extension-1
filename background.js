const DEFAULT_FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%232563eb'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Ctext x='32' y='41' text-anchor='middle' fill='%23ffffff' font-family='Arial, sans-serif' font-size='21' font-weight='800'%3EIV%3C/text%3E%3C/svg%3E";

const DEFAULT_DB = {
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
    updateHeadline: "এক্সটেনশনটি সফলভাবে আপডেট ও সক্রিয় হয়েছে!",
    updateNotes: "নতুন ভার্সনে যুক্ত হয়েছে Chrome প্রোফাইল লগিন করার সাথে সাথে অটোমেটিক আপডেট পেইজ ওপেন, ১-ক্লিক Gmail অটো-রেজিস্টার/লগিন, এডমিন প্যানেল থেকে টুলবার আইকন পরিবর্তন এবং ইউজার-ভিত্তিক Passport ও BGD এক্সট্রাক্ট রিপোর্ট।",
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
    popupAndCaptcha: {
      autoCaptcha: true,
      blockPopups: true
    }
  },
  payments: [
    {
      id: "PAY-1001",
      userId: "usr_demo_1",
      userName: "Raindrop Demo User",
      userEmail: "demo@raindrop.com",
      method: "bKash",
      senderNumber: "01700000000",
      trxId: "BKS998812",
      amount: 500,
      status: "Approved",
      createdAt: new Date().toISOString()
    }
  ],
  profiles: [],
  tempIds: [
    {
      id: "TEMP-IVAC-901",
      applicant: "Sample Applicant",
      portal: "IVAC",
      createdAt: "2026-12-10"
    }
  ],
  serviceUsageLogs: [],
  activityLogs: []
};

async function openUpdatePageInNewTab(forceOpen = false) {
  try {
    const res = await chrome.storage.local.get(["ivap_db", "ivap_last_opened_profile_email"]);
    const db = res.ivap_db || DEFAULT_DB;
    if (!forceOpen && db.adminConfig && db.adminConfig.autoOpenUpdatePage === false) {
      return;
    }

    const updateUrl = chrome.runtime.getURL("update.html");
    const existingTabs = await chrome.tabs.query({ url: updateUrl });
    if (existingTabs && existingTabs.length > 0) {
      await chrome.tabs.update(existingTabs[0].id, { active: true });
      return;
    }

    await chrome.tabs.create({ url: updateUrl, active: true });
  } catch (err) {
    console.warn("Could not open update.html:", err);
  }
}

async function autoSyncChromeProfileAndNotify(triggerReason = "startup") {
  if (!chrome.identity || !chrome.identity.getProfileUserInfo) return;

  chrome.identity.getProfileUserInfo({ accountStatus: "ANY" }, async (info) => {
    const email = (info?.email || "").trim().toLowerCase();
    if (!email) return;

    const res = await chrome.storage.local.get(["ivap_db", "ivap_last_opened_profile_email"]);
    const db = res.ivap_db || JSON.parse(JSON.stringify(DEFAULT_DB));
    if (!Array.isArray(db.users)) db.users = [];

    let user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      user = {
        id: "usr_gmail_" + Date.now(),
        name: email.split("@")[0],
        email,
        whatsapp: "",
        waOptIn: true,
        password: "",
        agency: "Raindrop Tours and Travels",
        authProvider: "gmail",
        balance: 0,
        loginCount: 1,
        lastLogin: new Date().toISOString()
      };
      db.users.push(user);
    } else {
      user.loginCount = Number(user.loginCount || 0) + 1;
      user.lastLogin = new Date().toISOString();
    }

    db.sessionUserId = user.id;
    await chrome.storage.local.set({
      ivap_db: db,
      ivap_last_opened_profile_email: email
    });

    if (triggerReason === "signin_changed" || res.ivap_last_opened_profile_email !== email) {
      await openUpdatePageInNewTab(false);
    }
  });
}

async function applyToolbarExtensionIcon(dataUrl) {
  if (!chrome.action || !chrome.action.setIcon) return;
  try {
    if (!dataUrl) {
      const canvas = new OffscreenCanvas(64, 64);
      const ctx = canvas.getContext("2d");
      const grad = ctx.createLinearGradient(0, 0, 64, 64);
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(1, "#2563eb");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(0, 0, 64, 64, 16);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 22px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("IV", 32, 34);
      const imgData = ctx.getImageData(0, 0, 64, 64);
      await chrome.action.setIcon({ imageData: { 64: imgData } });
      return;
    }

    const resp = await fetch(dataUrl);
    const blob = await resp.blob();
    const bitmap = await createImageBitmap(blob);
    const sizes = [16, 32, 48, 128];
    const imageDataMap = {};
    for (const sz of sizes) {
      const canvas = new OffscreenCanvas(sz, sz);
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, sz, sz);
      ctx.drawImage(bitmap, 0, 0, sz, sz);
      imageDataMap[sz] = ctx.getImageData(0, 0, sz, sz);
    }
    await chrome.action.setIcon({ imageData: imageDataMap });
  } catch (err) {
    console.warn("Toolbar icon update fallback:", err);
  }
}

async function syncToolbarIconFromStorage() {
  const res = await chrome.storage.local.get(["ivap_db"]);
  const customExtIcon = res?.ivap_db?.adminConfig?.extensionIconDataUrl || "";
  await applyToolbarExtensionIcon(customExtIcon);
}

// 1. Automatically open update.html when extension is installed or updated
chrome.runtime.onInstalled.addListener(async (details) => {
  const existing = await chrome.storage.local.get(["ivap_db"]);
  if (!existing.ivap_db) {
    await chrome.storage.local.set({ ivap_db: DEFAULT_DB });
  }
  await syncToolbarIconFromStorage();
  await autoSyncChromeProfileAndNotify("installed");
  if (details.reason === "install" || details.reason === "update") {
    await openUpdatePageInNewTab(false);
  }
});

// 2. Automatically open update.html when Chrome profile starts up
chrome.runtime.onStartup.addListener(async () => {
  await syncToolbarIconFromStorage();
  await autoSyncChromeProfileAndNotify("startup");
  await openUpdatePageInNewTab(false);
});

// 3. Automatically open update.html immediately when user signs into Chrome Profile
if (chrome.identity && chrome.identity.onSignInChanged) {
  chrome.identity.onSignInChanged.addListener(async (account, signedIn) => {
    if (signedIn) {
      await autoSyncChromeProfileAndNotify("signin_changed");
      await openUpdatePageInNewTab(false);
    }
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.ivap_db) {
    const newIcon = changes.ivap_db.newValue?.adminConfig?.extensionIconDataUrl || "";
    applyToolbarExtensionIcon(newIcon);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "OPEN_UPDATE_PAGE") {
    openUpdatePageInNewTab(true).then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg?.type === "UPDATE_EXTENSION_ICON") {
    applyToolbarExtensionIcon(msg.iconDataUrl || "")
      .then(() => sendResponse({ ok: true }))
      .catch((e) => sendResponse({ ok: false, error: e?.message || "Icon update failed" }));
    return true;
  }

  if (msg?.type === "AUTOFILL_ACTIVE_TAB") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (!activeTab?.id) {
        sendResponse({ ok: false, error: "কোনো অ্যাক্টিভ ট্যাব পাওয়া যায়নি।" });
        return;
      }
      chrome.tabs.sendMessage(
        activeTab.id,
        { type: "RUN_AUTOFILL", profile: msg.profile, options: msg.options },
        (res) => {
          if (chrome.runtime.lastError) {
            sendResponse({ ok: false, error: "এই পেজে অটোফিল স্ক্রিপ্ট চালু করা যায়নি। IVAC বা ওয়েব ফর্ম পেজ রিলোড করে আবার চেষ্টা করুন।" });
          } else {
            sendResponse(res || { ok: true, filledCount: 0 });
          }
        }
      );
    });
    return true;
  }

  if (msg?.type === "OPEN_SIDE_PANEL") {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      try {
        const winId = tabs[0]?.windowId;
        if (chrome.sidePanel && winId) {
          await chrome.sidePanel.open({ windowId: winId });
          sendResponse({ ok: true });
        } else {
          sendResponse({ ok: false, error: "এই ব্রাউজারে Side Panel সাপোর্ট করছে না।" });
        }
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || "Side Panel খোলা যায়নি।" });
      }
    });
    return true;
  }
});
