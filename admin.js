const STORAGE_KEY = "ivap_site_data_v1";
const AUTH_KEY = "ivap_admin_logged";
let currentData = null;

const FALLBACK_DATA = {
    adminPassword: "admin123",
    title: "Indian Visa Autofill Pro",
    versionBadge: "v11.0 MAJOR UPGRADE",
    toolsBadge: "☆ 15+ TOOLS 100% FREE",
    ticker: "Startup Captcha Now 0.30 Cr + 1 Free Refill • Previous Visa Extraction • Smart Re-Upload • Print-Ready PDFs",
    heroSummary: "Version 11.0-এ যুক্ত হলো Previous Visa Extraction, 0.30 Cr Startup Captcha + Free Refill, Medical Hospital Auto-Fill, Smart Re-Upload এবং Print-Ready PDF — সাথে ১৫টিরও বেশি টুল সম্পূর্ণ ফ্রি!",
    heroSubnote: "যেকোনো ফিচারে ক্লিক করলেই সহজ ভাষায় কিভাবে ব্যবহার করবেন এবং খরচ কত (বেশিরভাগই 100% FREE!) দেখতে পারবেন।",
    videoUrl: "https://www.facebook.com/",
    calloutDesc: "Once you extract a profile, unlimited multi-page visa autofill, Visa Undertaking, Minor Consent Form, Indian e-Arrival, Air Suvidha, Travel Tax, Port Tax, 1-Click Photo Upload, Document Compression & Re-Upload, BGD Reprint, Profile Editor, Custom Hotels, and Full Data Backup all cost 0 Credits!",
    fbUrl: "https://www.facebook.com/",
    stats: [
        { value: "Unlimited", title: "15+ Tools", sub: "100% Free Forever (0 Credits)" },
        { value: "0.30 Cr", title: "Startup Captcha + 1st Refill FREE", sub: "Reduced from 0.50 Cr" },
        { value: "100% Free", title: "Form Autofill & Compression", sub: "All Pages & Portal-Ready PDFs" }
    ],
    features: []
};

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
    } catch (e) {}
    if (window.DEFAULT_SITE_DATA) {
        return JSON.parse(JSON.stringify(window.DEFAULT_SITE_DATA));
    }
    return JSON.parse(JSON.stringify(FALLBACK_DATA));
}

function showToast(msg) {
    const toast = document.getElementById("toastMsg");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3500);
}

function updateKpiStats() {
    const list = Array.isArray(currentData.features) ? currentData.features : [];
    const total = list.length;
    const freeCount = list.filter((f) => Boolean(f.isFree)).length;
    const paidCount = total - freeCount;

    document.getElementById("kpiTotal").textContent = total;
    document.getElementById("kpiFree").textContent = freeCount;
    document.getElementById("kpiPaid").textContent = paidCount;
}

function getCategoryLabel(cat) {
    if (cat === "new") return "v11.0 Brand New";
    if (cat === "v10") return "v10 Services";
    return "Core Services";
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

function renderAdminFeatures() {
    const container = document.getElementById("adminFeaturesContainer");
    container.innerHTML = "";

    const q = (document.getElementById("searchFeatureInput")?.value || "").trim().toLowerCase();
    const catFilter = document.getElementById("categoryFilterSelect")?.value || "all";

    currentData.features.forEach((feat, index) => {
        if (catFilter !== "all" && feat.category !== catFilter) return;
        if (
            q &&
            !(feat.title || "").toLowerCase().includes(q) &&
            !(feat.subtitle || "").toLowerCase().includes(q) &&
            !(feat.badgeText || "").toLowerCase().includes(q)
        ) {
            return;
        }

        const isCollapsed = index > 0 && !q && catFilter === "all";

        const div = document.createElement("div");
        div.className = `feature-item ${isCollapsed ? "collapsed" : ""}`;
        div.innerHTML = `
            <div class="feature-top">
                <div class="feature-title-wrap">
                    <strong>#${index + 1} — ${feat.icon || "✨"} ${feat.title || "নতুন ফিচার"}</strong>
                    <span class="cat-pill">${getCategoryLabel(feat.category)}</span>
                </div>
                <div class="feature-controls">
                    <button type="button" class="btn-mini" data-toggle-card>Edit / Toggle</button>
                    <button type="button" class="btn-mini" data-up="${index}" title="উপরে নিন">↑</button>
                    <button type="button" class="btn-mini" data-down="${index}" title="নিচে নিন">↓</button>
                    <button type="button" class="btn-danger" data-del="${index}">🗑️ মুছুন</button>
                </div>
            </div>
            <div class="feature-body">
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
            </div>
        `;
        container.appendChild(div);
    });

    container.querySelectorAll("[data-toggle-card]").forEach((btn) => {
        btn.addEventListener("click", () => {
            btn.closest(".feature-item").classList.toggle("collapsed");
        });
    });

    container.querySelectorAll("[data-up]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.up);
            if (idx > 0) {
                const temp = currentData.features[idx - 1];
                currentData.features[idx - 1] = currentData.features[idx];
                currentData.features[idx] = temp;
                renderAdminFeatures();
            }
        });
    });

    container.querySelectorAll("[data-down]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.down);
            if (idx < currentData.features.length - 1) {
                const temp = currentData.features[idx + 1];
                currentData.features[idx + 1] = currentData.features[idx];
                currentData.features[idx] = temp;
                renderAdminFeatures();
            }
        });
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
            renderAdminFeatures();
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
        const expectedPass = currentData.adminPassword || "admin123";
        if (passInput.value === expectedPass) {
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

    document.getElementById("searchFeatureInput").addEventListener("input", renderAdminFeatures);
    document.getElementById("categoryFilterSelect").addEventListener("change", renderAdminFeatures);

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
        renderAdminFeatures();
    });

    document.getElementById("saveLocalBtn").addEventListener("click", () => {
        syncTopFieldsToData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData));
        showToast("✅ ব্রাউজারে প্রিভিউ সেভ হয়েছে! 'Live Page' বাটনে ক্লিক করে দেখতে পারেন।");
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
            currentData = JSON.parse(JSON.stringify(window.DEFAULT_SITE_DATA || FALLBACK_DATA));
            populateAdminForm();
            showToast("↺ ডিফল্ট ডাটা রিস্টোর করা হয়েছে।");
        }
    });
});
