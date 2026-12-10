const extensionConfig = {
    name: "আপনার এক্সটেনশনের নাম",
    version: "v1.0.0",
    repoUrl: "https://github.com/your-username/your-repo"
};

document.addEventListener("DOMContentLoaded", () => {
    const extTitleEl = document.getElementById("extTitle");
    const extVersionEl = document.getElementById("extVersion");
    const changelogVersionEl = document.getElementById("changelogVersion");
    const footerNameEl = document.getElementById("footerName");
    const githubLinkEl = document.getElementById("githubLink");
    const issueLinkEl = document.getElementById("issueLink");
    const statusPillEl = document.getElementById("statusPill");
    const yearEl = document.getElementById("year");

    if (extTitleEl) extTitleEl.textContent = extensionConfig.name;
    if (extVersionEl) extVersionEl.textContent = extensionConfig.version;
    if (changelogVersionEl) changelogVersionEl.textContent = extensionConfig.version;
    if (footerNameEl) footerNameEl.textContent = extensionConfig.name;

    if (githubLinkEl) githubLinkEl.href = extensionConfig.repoUrl;
    if (issueLinkEl) issueLinkEl.href = `${extensionConfig.repoUrl}/issues`;

    const params = new URLSearchParams(window.location.search);
    const eventType = params.get("reason");
    const verParam = params.get("v");

    if (verParam && extVersionEl && changelogVersionEl) {
        extVersionEl.textContent = verParam;
        changelogVersionEl.textContent = verParam;
    }

    if (statusPillEl) {
        if (eventType === "install") {
            statusPillEl.textContent = "🎉 সফলভাবে ইনস্টল হয়েছে!";
        } else if (eventType === "update") {
            statusPillEl.textContent = "🔄 সফলভাবে আপডেট হয়েছে!";
        }
    }

    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }
});
