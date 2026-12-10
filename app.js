function getActiveData() {
    try {
        const saved = localStorage.getItem("ivap_site_data_v1");
        if (saved) {
            return JSON.parse(saved);
        }
    } catch (e) {
        console.warn("Local storage read failed, using default data.js");
    }
    return window.DEFAULT_SITE_DATA;
}

function escapeHTML(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function renderVersionCluster(versionRaw, toolsRaw) {
    const cleanVer = String(versionRaw || "v11.0").replace(/MAJOR UPGRADE/i, "").trim() || "v11.0";
    const cleanTools = String(toolsRaw || "15+ TOOLS 100% FREE").replace(/^☆\s*/, "").trim();

    return `
        <span class="version-num" id="versionBadge">${escapeHTML(cleanVer)}</span>
        <span class="upgrade-pill" id="upgradeBadge">☆ MAJOR UPGRADE</span>
        <span class="free-pill" id="toolsBadge">${escapeHTML(cleanTools)}</span>
    `;
}

function renderTickerBanner(tickerRaw) {
    const parts = String(tickerRaw || "")
        .split("•")
        .map((s) => s.trim())
        .filter(Boolean);

    if (!parts.length) return "";

    const toneClasses = ["ticker-gold", "ticker-gold", "ticker-warm", "ticker-silver"];
    const itemsHtml = parts
        .map((part, idx) => {
            const tone = toneClasses[idx % toneClasses.length];
            const dot = idx < parts.length - 1 ? `<span class="ticker-dot">•</span>` : "";
            return `<span class="ticker-part ${tone}">${escapeHTML(part)}</span>${dot}`;
        })
        .join("");

    return `<span class="ticker-star">☆</span>${itemsHtml}`;
}

function renderFeatureCard(item) {
    const badgeClass = item.isFree ? "cost-free" : "cost-paid";
    const openClass = item.defaultOpen ? "open" : "";

    return `
        <article class="acc-item ${openClass}" data-id="${escapeHTML(item.id)}">
            <button type="button" class="acc-header" aria-expanded="${item.defaultOpen ? "true" : "false"}">
                <div class="acc-left">
                    <div class="acc-icon">${escapeHTML(item.icon || "✨")}</div>
                    <div class="acc-titles">
                        <h3>${escapeHTML(item.title)}</h3>
                        <p>${escapeHTML(item.subtitle)}</p>
                    </div>
                </div>
                <div class="acc-right">
                    <span class="cost-badge ${badgeClass}">${escapeHTML(item.badgeText)}</span>
                    <span class="chevron-btn">▼</span>
                </div>
            </button>
            <div class="acc-body">
                <p class="acc-desc">${escapeHTML(item.description)}</p>
                <div class="how-to-box">
                    <div class="how-to-label">HOW TO USE</div>
                    <div class="how-to-text">${escapeHTML(item.howToUse)}</div>
                </div>
                <div class="cost-footer">
                    <strong>Cost:</strong> ${escapeHTML(item.costDetail)}
                </div>
            </div>
        </article>
    `;
}

document.addEventListener("DOMContentLoaded", () => {
    const data = getActiveData();

    document.getElementById("extTitle").textContent = data.title;
    document.getElementById("versionCluster").innerHTML = renderVersionCluster(data.versionBadge, data.toolsBadge);
    document.getElementById("tickerText").innerHTML = renderTickerBanner(data.ticker);
    document.getElementById("heroSummary").textContent = data.heroSummary;
    document.getElementById("heroSubnote").textContent = data.heroSubnote;
    document.getElementById("calloutDesc").textContent = data.calloutDesc;

    const videoLink = document.getElementById("videoLink");
    if (videoLink) videoLink.href = data.videoUrl || "#";

    const fbLink = document.getElementById("fbLink");
    if (fbLink) fbLink.href = data.fbUrl || "#";

    const statsGrid = document.getElementById("statsGrid");
    if (statsGrid && Array.isArray(data.stats)) {
        statsGrid.innerHTML = data.stats
            .map(
                (st) => `
                <div class="stat-card">
                    <span class="stat-value">${escapeHTML(st.value)}</span>
                    <span class="stat-title">${escapeHTML(st.title)}</span>
                    <span class="stat-sub">${escapeHTML(st.sub)}</span>
                </div>
            `
            )
            .join("");
    }

    const newFeatures = data.features.filter((f) => f.category === "new");
    const v10Features = data.features.filter((f) => f.category === "v10");
    const coreFeatures = data.features.filter((f) => f.category === "core");

    document.getElementById("newFeaturesList").innerHTML = newFeatures.map(renderFeatureCard).join("");
    document.getElementById("v10FeaturesList").innerHTML = v10Features.map(renderFeatureCard).join("");
    document.getElementById("coreFeaturesList").innerHTML = coreFeatures.map(renderFeatureCard).join("");

    document.querySelectorAll(".acc-header").forEach((btn) => {
        btn.addEventListener("click", () => {
            const card = btn.closest(".acc-item");
            const isOpen = card.classList.toggle("open");
            btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });
    });
});
