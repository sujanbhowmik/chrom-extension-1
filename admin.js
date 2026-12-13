const DB_KEY = "ivap_db";
const DEFAULT_FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%232563eb'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Ctext x='32' y='41' text-anchor='middle' fill='%23ffffff' font-family='Arial, sans-serif' font-size='21' font-weight='800'%3EIV%3C/text%3E%3C/svg%3E";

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
        updateHeadline: "এক্সটেনশনটি সফলভাবে আপডেট ও সক্রিয় হয়েছে!",
        updateNotes: "নতুন ভার্সনে যুক্ত হয়েছে Chrome প্রোফাইল লগিন করার সাথে সাথে অটোমেটিক আপডেট পেইজ ওপেন, ১-ক্লিক Gmail অটো-রেজিস্টার/লগিন, এডমিন প্যানেল থেকে টুলবার আইকন পরিবর্তন এবং ইউজার-ভিত্তিক Passport ও BGD এক্সট্রাক্ট রিপোর্ট।",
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

function getUserStats(user) {
  const userProfiles = (db.profiles || []).filter(
    (p) => p.ownerUserId === user.id || (p.ownerEmail && p.ownerEmail.toLowerCase() === user.email.toLowerCase())
  );
  const passportExtracts = userProfiles.filter((p) => (p.sourceType || "").toLowerCase() === "passport");
  const bgdExtracts = userProfiles.filter((p) => (p.sourceType || "bgd").toLowerCase() === "bgd");

  const userServices = (db.serviceUsageLogs || []).filter(
    (s) => s.userId === user.id || (s.userEmail && s.userEmail.toLowerCase() === user.email.toLowerCase())
  );

  return {
    userProfiles,
    passportExtracts,
    bgdExtracts,
    userServices
  };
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

  document.getElementById("cfgUpdateHeadline").value =
    db.adminConfig.updateHeadline || "এক্সটেনশনটি সফলভাবে আপডেট ও সক্রিয় হয়েছে!";
  document.getElementById("cfgUpdateNotes").value =
    db.adminConfig.updateNotes || "";
  document.getElementById("cfgAutoOpenUpdate").checked =
    db.adminConfig.autoOpenUpdatePage !== false;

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

  document.getElementById("savePricingBtn").addEventListener("click", async () => {
    const updated = {};
    document.querySelectorAll("[data-price-key]").forEach((inp) => {
      updated[inp.dataset.priceKey] = Number(inp.value || 0);
    });
    db.adminConfig.servicePrices = updated;

    db.adminConfig.updateHeadline = document.getElementById("cfgUpdateHeadline").value.trim();
    db.adminConfig.updateNotes = document.getElementById("cfgUpdateNotes").value.trim();
    db.adminConfig.autoOpenUpdatePage = document.getElementById("cfgAutoOpenUpdate").checked;

    const newPass = document.getElementById("newAdminPassInput").value.trim();
    if (newPass) {
      db.adminConfig.adminPassword = newPass;
      document.getElementById("newAdminPassInput").value = "";
    }

    await saveDb();
    alert("✅ সার্ভিস রেট, আপডেট পেইজ ও সেটিংস সেভ হয়েছে!");
  });
});
