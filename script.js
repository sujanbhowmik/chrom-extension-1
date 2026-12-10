const config = {
    name: "Smart Extension",
    extensionId: "pdobffaogpipbfihagnhgfooejfecald",
    version: "v1.0.0",
    repoUrl: "https://github.com/your-username/your-repo"
};

document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const reason = params.get("reason");
    const ver = params.get("v") || config.version;

    const brandBadge = document.getElementById("brandBadge");
    const extName = document.getElementById("extName");
    const extIdLabel = document.getElementById("extIdLabel");
    const versionChip = document.getElementById("versionChip");
    const metricVersion = document.getElementById("metricVersion");
    const releaseTag = document.getElementById("releaseTag");
    const statusBadge = document.getElementById("statusBadge");
    const repoBtn = document.getElementById("repoBtn");
    const supportLink = document.getElementById("supportLink");
    const footerBrand = document.getElementById("footerBrand");
    const yearText = document.getElementById("yearText");

    if (brandBadge && config.name.trim()) {
        brandBadge.textContent = config.name.trim().charAt(0).toUpperCase();
    }
    if (extName) extName.textContent = config.name;
    if (extIdLabel) extIdLabel.textContent = `ID: ${config.extensionId}`;
    if (versionChip) versionChip.textContent = ver;
    if (metricVersion) metricVersion.textContent = ver;
    if (releaseTag) releaseTag.textContent = `Release ${ver}`;
    if (footerBrand) footerBrand.textContent = config.name;

    if (repoBtn) repoBtn.href = config.repoUrl;
    if (supportLink) supportLink.href = `${config.repoUrl}/issues`;

    if (statusBadge) {
        if (reason === "install") {
            statusBadge.textContent = "🎉 সফলভাবে ইনস্টল হয়েছে";
        } else if (reason === "update") {
            statusBadge.textContent = "🔄 সফলভাবে আপডেট হয়েছে";
        }
    }

    if (yearText) {
        yearText.textContent = new Date().getFullYear();
    }
});
