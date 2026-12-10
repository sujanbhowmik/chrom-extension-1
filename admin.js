const STORAGE_KEY = "ivap_site_data_v1";
const AUTH_KEY = "ivap_admin_logged";
let currentData = null;

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
    } catch (e) {}
    return JSON.parse(JSON.stringify(window.DEFAULT_SITE_DATA));
}

function showToast(msg) {
    const toast = document.getElementById("toastMsg");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3500);
}

function updateKpiStats() {
    const total = currentData.features.length;
    const freeCount = currentData.features.filter((f) => f.isFree).length;
    const paidCount = total - freeCount;

    document.getElementById("kpiTotal").textContent = total;
    document.getElementById("kpiFree").textContent = freeCount;
    document.getElementById("kpiPaid").textContent = paidCount;
}

function populateAdminForm() {
    document.getElementById("inpTitle").value = currentData.title || "";
    document.getElementById("inpVersion").value = currentData.versionBadge || "";
    document.getElementById("inpToolsBadge").value = currentData.toolsBadge || "";
    document.getElementById("inpVideoUrl").value = currentData.videoUrl || "";
    document.getElementById("inpTicker").value = currentData.ticker || "";
    document.getElementById("inpHeroSummary").value = currentData.heroSummary || "";
    document.getElementById("inpHeroSubnote").value = currentData.heroSubnote || "";
    document.getElementById("inpCalloutDesc").value = currentData.calloutDesc || "";
    document.getElementById("inpFbUrl").value = currentData.fbUrl || "";

    updateKpiStats();
    renderAdminFeatures();
}

function renderAdminFeatures(filterQuery = "") {
    const container = document.getElementById("adminFeaturesContainer");
    container.innerHTML = "";
    const q = filterQuery.trim().toLowerCase();

    currentData.features.forEach((feat, index) => {
        if (q && !(feat.title || "").toLowerCase().includes(q) && !(feat.subtitle || "").toLowerCase().includes(q)) {
            return;
        }

        const div = document.createElement("div");
        div.className = "admin-feature-item";
        div.innerHTML = `
            <div class="admin-feature-top">
                <strong>#${index + 1} — ${feat.icon || "✨"} ${feat.title || "নতুন ফিচার"}</strong>
                <button type="button" class="btn-admin-danger" data-del="${index}">🗑️ মুছুন</button>
            </div>
            <div class="form-grid">
                <div class="form-group">
                    <label>ক্যাটাগরি</label>
                    <select data-field="category" data-idx="${index}">
                        <option value="new" ${feat.category === "new" ? "selected" : ""}>Version 11.0 Brand New</option>
                        <option value="v10" ${feat.category === "v10" ? "selected" : ""}>Version 10 Services</option>
                        <option value="core" ${feat.category === "core" ? "selected" : ""}>Core & Earlier Services</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>আইকন (Emoji)</label>
                    <input type="text" data-field="icon" data-idx="${index}" value="${feat.icon || "✨"}">
                </div>
                <div class="form-group">
                    <label>ফিচার টাইটেল</label>
                    <input type="text" data-field="title" data-idx="${index}" value="${(feat.title || "").replace(/"/g, "&quot;")}">
                </div>
                <div class="form-group">
                    <label>ক্রেডিট ব্যাজ টেক্সট</label>
                    <input type="text" data-field="badgeText" data-idx="${index}" value="${(feat.badgeText || "").replace(/"/g, "&quot;")}">
                </div>
                <div class="form-group full-col">
                    <label>সাব-টাইটেল</label>
                    <input type="text" data-field="subtitle" data-idx="${index}" value="${(feat.subtitle || "").replace(/"/g, "&quot;")}">
                </div>
                <div class="form-group full-col">
                    <label>বিস্তারিত বিবরণ</label>
                    <textarea rows="2" data-field="description" data-idx="${index}">${feat.description || ""}</textarea>
                </div>
                <div class="form-group full-col">
                    <label>HOW TO USE নির্দেশিকা</label>
                    <textarea rows="2" data-field="howToUse" data-idx="${index}">${feat.howToUse || ""}</textarea>
                </div>
                <div class="form-group">
                    <label>Cost বিস্তারিত</label>
                    <input type="text" data-field="costDetail" data-idx="${index}" value="${(feat.costDetail || "").replace(/"/g, "&quot;")}">
                </div>
                <div class="form-group">
                    <label>ব্যাজ রঙ (Free না Paid?)</label>
                    <select data-field="isFree" data-idx="${index}">
                        <option value="true" ${feat.isFree ? "selected" : ""}>Green (100% FREE)</option>
                        <option value="false" ${!feat.isFree ? "selected" : ""}>Amber (Credit / Paid)</option>
                    </select>
                </div>
            </div>
        `;
        container.appendChild(div);
    });

    container.querySelectorAll("[data-field]").forEach((el) => {
        el.addEventListener("input", (e) => {
            const idx = Number(e.target.dataset.idx);
            const field = e.target.dataset.field;
            let val = e.target.value;
            if (field === "isFree") {
                val = val === "true";
                currentData.features[idx][field] = val;
                updateKpiStats();
            } else {
                currentData.features[idx][field] = val;
            }
        });
    });

    container.querySelectorAll("[data-del]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const idx = Number(e.target.dataset.del);
            currentData.features.splice(idx, 1);
            updateKpiStats();
            renderAdminFeatures(document.getElementById("searchFeatureInput").value);
        });
    });
}

function syncTopFieldsToData() {
    currentData.title = document.getElementById("inpTitle").value;
    currentData.versionBadge = document.getElementById("inpVersion").value;
    currentData.toolsBadge = document.getElementById("inpToolsBadge").value;
    currentData.videoUrl = document.getElementById("inpVideoUrl").value;
    currentData.ticker = document.getElementById("inpTicker").value;
    currentData.heroSummary = document.getElementById("inpHeroSummary").value;
    currentData.heroSubnote = document.getElementById("inpHeroSubnote").value;
    currentData.calloutDesc = document.getElementById("inpCalloutDesc").value;
    currentData.fbUrl = document.getElementById("inpFbUrl").value;

    const newPass = document.getElementById("inpNewPass").value.trim();
    if (newPass) {
        currentData.adminPassword = newPass;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    currentData = loadData();

    const loginBox = document.getElementById("loginBox");
    const adminDashboard = document.getElementById("adminDashboard");
    const loginBtn = document.getElementById("loginBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const passInput = document.getElementById("adminPassInput");
    const loginError = document.getElementById("loginError");

    function unlockAdmin() {
        loginBox.classList.add("hidden");
        adminDashboard.classList.remove("hidden");
        populateAdminForm();
    }

    function lockAdmin() {
        sessionStorage.removeItem(AUTH_KEY);
        passInput.value = "";
        loginError.textContent = "";
        adminDashboard.classList.add("hidden");
        loginBox.classList.remove("hidden");
    }

    if (sessionStorage.getItem(AUTH_KEY) === "1") {
        unlockAdmin();
    }

    loginBtn.addEventListener("click", () => {
        if (passInput.value === currentData.adminPassword) {
            sessionStorage.setItem(AUTH_KEY, "1");
            unlockAdmin();
        } else {
            loginError.textContent = "ভুল পাসওয়ার্ড! আবার চেষ্টা করুন।";
        }
    });

    logoutBtn.addEventListener("click", () => {
        lockAdmin();
    });

    passInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") loginBtn.click();
    });

    document.getElementById("searchFeatureInput").addEventListener("input", (e) => {
        renderAdminFeatures(e.target.value);
    });

    document.getElementById("addFeatureBtn").addEventListener("click", () => {
        currentData.features.unshift({
            id: "f_" + Date.now(),
            category: "new",
            icon: "🆕",
            title: "নতুন ফিচারের নাম",
            subtitle: "সংক্ষিপ্ত বিবরণ লিখুন",
            badgeText: "100% FREE",
            isFree: true,
            defaultOpen: false,
            description: "ফিচারটি কীভাবে কাজ করে তার বিস্তারিত লিখুন।",
            howToUse: "Step 1 > Step 2 > Step 3",
            costDetail: "0 Credits (100% FREE)."
        });
        updateKpiStats();
        renderAdminFeatures(document.getElementById("searchFeatureInput").value);
    });

    document.getElementById("saveLocalBtn").addEventListener("click", () => {
        syncTopFieldsToData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData));
        showToast("✅ ব্রাউজারে সেভ হয়েছে! 'লাইভ পেজ' বাটনে ক্লিক করে প্রিভিউ দেখতে পারেন।");
    });

    document.getElementById("exportDataBtn").addEventListener("click", () => {
        syncTopFieldsToData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData));

        const fileContent = "window.DEFAULT_SITE_DATA = " + JSON.stringify(currentData, null, 4) + ";\n";
        const blob = new Blob([fileContent], { type: "application/javascript;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "data.js";
        a.click();
        URL.revokeObjectURL(url);

        showToast("⬇️ নতুন data.js ডাউনলোড হয়েছে! এটি GitHub রিপোজিটরিতে আপলোড করে রিপ্লেস দিন।");
    });

    document.getElementById("resetBtn").addEventListener("click", () => {
        if (confirm("সব পরিবর্তন মুছে ডিফল্ট ডাটায় ফিরে যেতে চান?")) {
            localStorage.removeItem(STORAGE_KEY);
            currentData = JSON.parse(JSON.stringify(window.DEFAULT_SITE_DATA));
            populateAdminForm();
            showToast("↺ ডিফল্ট ডাটা রিস্টোর করা হয়েছে।");
        }
    });
});
