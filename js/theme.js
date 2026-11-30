(() => {
    const root = document.documentElement;
    const preferred = matchMedia("(prefers-color-scheme: dark)");
    let stored;
    try { stored = localStorage.getItem("inventory-theme"); } catch {}
    root.dataset.bsTheme = stored === "light" || stored === "dark"
        ? stored
        : preferred.matches ? "dark" : "light";

    document.addEventListener("DOMContentLoaded", () => {
        const button = document.querySelector("#theme-toggle");
        function updateButton() {
            const dark = root.dataset.bsTheme === "dark";
            button.setAttribute("aria-pressed", String(dark));
            button.querySelector("i").className = dark ? "bi bi-sun" : "bi bi-moon-stars";
            button.querySelector(".theme-label").textContent = dark ? "Светлая тема" : "Тёмная тема";
        }
        button.addEventListener("click", () => {
            root.dataset.bsTheme = root.dataset.bsTheme === "dark" ? "light" : "dark";
            try { localStorage.setItem("inventory-theme", root.dataset.bsTheme); } catch {}
            updateButton();
        });
        updateButton();
    });
})();
