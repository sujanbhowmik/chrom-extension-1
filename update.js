const DB_KEY = "ivap_db";
const DEFAULT_FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%232563eb'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Ctext x='32' y='41' text-anchor='middle' fill='%23ffffff' font-family='Arial, sans-serif' font-size='21' font-weight='800'%3EIV%3C/text%3E%3C/svg%3E";

let db = null;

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
      sessionUserId: null,
      adminConfig: {
        adminPassword: "admin123",
        faviconDataUrl: DEFAULT_FAVICON,
        extensionIconDataUrl: "",
        autoOpenUpdatePage: true,
        updateHeadline: "এক্সটেনশনটি সফলভাবে আপডেট ও সক্রিয় হয়েছে!",
        updateNotes: "নতুন ভার্সনে যুক্ত হয়েছে Chrome প্রোফাইল লগিন করার সাথে সাথে অটোমেটিক আপডেট পেইজ ওপেন, ১-ক্লিক Gmail অটো-রেজিস্টার/লগিন, এডমিন প্যানেল থেকে টুলবার আইকন পরিবর্তন এবং ইউজার-ভিত্তিক Passport ও BGD এক্সট্রাক্ট রিপোর্ট।",
        servicePrices: {}
      },
      payments: [],
      profiles: [],
      serviceUsageLogs: [],
      activityLogs: []
    };
  }

  if (!loaded.adminConfig) loaded.adminConfig = {};
  if (!Array.isArray(loaded.users)) loaded.users = [];
  if (!Array.isArray(loaded.activityLogs)) loaded.activityLogs = [];
  return loaded;
}

async function saveDb() {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [DB_KEY]: db });
  } else {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }
}

async function syncChromeProfileAccount() {
  const statusEl = document.getElementById("chromeProfileStatus");
  const extIdEl = document.getElementById("extIdLabel");

  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id) {
    extIdEl.textContent = `Extension ID: ${chrome.runtime.id}`;
  }

  if (typeof chrome !== "undefined" && chrome.identity && chrome.identity.getProfileUserInfo) {
    chrome.identity.getProfileUserInfo({ accountStatus: "ANY" }, async (info) => {
      if (info && info.email) {
        const email = info.email.trim().toLowerCase();
        statusEl.textContent = `Chrome Profile Connected: ${email}`;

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
        await saveDb();

        if (user.whatsapp) {
          document.getElementById("updWaInput").value = user.whatsapp;
          document.getElementById("updWaCurrent").textContent = `বর্তমান সেভ করা নম্বর: ${user.whatsapp}`;
        }
      } else {
        const activeUser = db.users.find((u) => u.id === db.sessionUserId);
        if (activeUser) {
          statusEl.textContent = `Active Account: ${activeUser.email}`;
          if (activeUser.whatsapp) {
            document.getElementById("updWaInput").value = activeUser.whatsapp;
            document.getElementById("updWaCurrent").textContent = `বর্তমান সেভ করা নম্বর: ${activeUser.whatsapp}`;
          }
        } else {
          statusEl.textContent = "Chrome Profile Ready • এক্সটেনশন পপআপ থেকে Gmail দিয়ে লগিন করুন";
        }
      }
    });
  } else {
    statusEl.textContent = "Web Preview Mode • Chrome Extension হিসেবে ইনস্টল করলে প্রোফাইল অটো-সিঙ্ক হবে";
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  db = await loadDb();

  const manifestVer =
    typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getManifest
      ? chrome.runtime.getManifest().version
      : "11.5.0";

  document.getElementById("updVersionBadge").textContent = `🎉 Version ${manifestVer} Installed`;

  const favIcon = db.adminConfig?.faviconDataUrl || DEFAULT_FAVICON;
  const brandIcon = db.adminConfig?.extensionIconDataUrl || favIcon;
  document.getElementById("updateFavicon").href = favIcon;
  document.getElementById("updBrandLogo").src = brandIcon;

  if (db.adminConfig?.updateHeadline) {
    document.getElementById("updHeadline").textContent = db.adminConfig.updateHeadline;
  }
  if (db.adminConfig?.updateNotes) {
    document.getElementById("updAnnouncementText").textContent = db.adminConfig.updateNotes;
  }

  const autoChk = document.getElementById("chkAutoOpenOnLogin");
  autoChk.checked = db.adminConfig?.autoOpenUpdatePage !== false;
  autoChk.addEventListener("change", async () => {
    db.adminConfig.autoOpenUpdatePage = autoChk.checked;
    await saveDb();
  });

  await syncChromeProfileAccount();

  document.getElementById("updWaForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const waNum = document.getElementById("updWaInput").value.trim();
    if (!waNum) return;

    let user = db.users.find((u) => u.id === db.sessionUserId) || db.users[0];
    if (user) {
      user.whatsapp = waNum;
      user.waOptIn = true;
      await saveDb();
      document.getElementById("updWaCurrent").textContent = `✅ সেভ হয়েছে: ${waNum} (WhatsApp Auto-Update ON)`;
      alert("📲 WhatsApp নম্বর সফলভাবে সেভ হয়েছে!");
    } else {
      alert("আগে Extension UI থেকে লগিন করুন।");
    }
  });

  document.getElementById("closeUpdateTabBtn").addEventListener("click", () => {
    window.close();
  });
});
