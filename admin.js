const DB_KEY = "ivap_db";
let db = null;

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

async function loadDb() {
  const res = await chrome.storage.local.get([DB_KEY]);
  return res.ivap_db || {
    users: [],
    adminConfig: { adminPassword: "admin123", servicePrices: {} },
    payments: []
  };
}

async function saveDb() {
  await chrome.storage.local.set({ [DB_KEY]: db });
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

  renderPricingInputs();

  document.getElementById("usersTableBody").innerHTML = users
    .map(
      (u) => `
      <tr>
        <td>${u.name || "-"}</td>
        <td>${u.email}</td>
        <td>${u.agency || "-"}</td>
        <td><strong>${Number(u.loginCount || 0)}</strong></td>
        <td>${u.lastLogin ? new Date(u.lastLogin).toLocaleString() : "-"}</td>
        <td><strong>৳${Number(u.balance || 0)}</strong></td>
      </tr>
    `
    )
    .join("");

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

  const loginBox = document.getElementById("adminLoginBox");
  const panel = document.getElementById("adminPanel");

  function openPanel() {
    loginBox.classList.add("hidden");
    panel.classList.remove("hidden");
    renderDashboard();
  }

  if (sessionStorage.getItem("ivap_ext_admin_auth") === "1") {
    openPanel();
  }

  document.getElementById("adminLoginBtn").addEventListener("click", () => {
    const pass = document.getElementById("adminPassInput").value;
    const expected = db.adminConfig?.adminPassword || "admin123";
    if (pass === expected) {
      sessionStorage.setItem("ivap_ext_admin_auth", "1");
      openPanel();
    } else {
      document.getElementById("adminLoginErr").textContent = "ভুল এডমিন পাসওয়ার্ড!";
    }
  });

  document.getElementById("adminLogoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem("ivap_ext_admin_auth");
    panel.classList.add("hidden");
    loginBox.classList.remove("hidden");
  });

  document.getElementById("savePricingBtn").addEventListener("click", async () => {
    const updated = {};
    document.querySelectorAll("[data-price-key]").forEach((inp) => {
      updated[inp.dataset.priceKey] = Number(inp.value || 0);
    });
    db.adminConfig.servicePrices = updated;
    await saveDb();
    alert("✅ সার্ভিস পেমেন্ট/ক্রেডিট রেট সেভ হয়েছে!");
  });
});
