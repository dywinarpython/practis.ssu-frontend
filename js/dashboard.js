import { getList } from "./api.js";
import { badge, compareValues, escapeHtml, formatDate, formatMoney, movementLabels, referenceName, showFeedback, stateRow } from "./common.js";

const endpoints = ["warehouses", "material-values", "responsible-persons", "movements", "transfers"];
const refresh = document.querySelector("[data-action=refresh]");
const message = document.querySelector("[data-feedback]");
const operations = document.querySelector("#recent-operations");
const chart = document.querySelector(".inventory-ring");

function setMetric(name, value) {
    document.querySelector('[data-metric="' + name + '"]').textContent = value ?? "—";
}

function showMetrics(data) {
    const values = data["material-values"];
    setMetric("warehouses", data.warehouses?.filter((row) => row.status === "ACTIVE").length);
    setMetric("people", data["responsible-persons"]?.length);
    setMetric("values", values?.length);
    setMetric("cost", values && formatMoney(values.reduce((sum, row) => sum + (Number(row.cost) || 0), 0)));

    const active = values?.filter((row) => row.status === "ACTIVE").length;
    const archived = values?.filter((row) => row.status === "DELETED").length;
    const percent = values?.length ? Math.round(active * 100 / values.length) : null;
    setMetric("active", active);
    setMetric("archived", archived);
    setMetric("active-share", percent == null ? "—" : percent + "%");
    chart.style.setProperty("--active-share", (percent ?? 0) + "%");
    chart.setAttribute("aria-label", percent == null ? "Доля ценностей на учёте недоступна" :
        percent + "% ценностей на учёте");
}

function showOperations(data) {
    const lookups = Object.fromEntries(
        ["warehouses", "material-values", "responsible-persons"].map((name) => [
            name, new Map((data[name] || []).map((record) => [String(record.id), record]))
        ])
    );
    const movements = (data.movements || []).map((row) => ({
        ...row,
        label: movementLabels[row.movementType] ?? row.movementType,
        place: referenceName(lookups, "warehouses", row.warehouseId)
    }));
    const transfers = (data.transfers || []).map((row) => ({
        ...row, label: "Передача", place: referenceName(lookups, "responsible-persons", row.toResponsiblePersonId)
    }));

    operations.innerHTML = [...movements, ...transfers]
        .sort((a, b) => compareValues(b.date, a.date) || b.id - a.id)
        .slice(0, 8)
        .map((row) => "<tr><td>" + escapeHtml(formatDate(row.date)) + "</td><td>" + escapeHtml(row.label) +
            "</td><td>" + escapeHtml(referenceName(lookups, "material-values", row.materialValueId)) +
            "</td><td>" + escapeHtml(row.place) + "</td><td>" + badge(row.status) + "</td></tr>")
        .join("") || stateRow(5, data.movements && data.transfers ? "Операций пока нет." : "Журнал пока недоступен.");
}

async function loadDashboard() {
    refresh.disabled = true;
    operations.setAttribute("aria-busy", "true");
    showFeedback(message, "Загружаем сводку…");
    const data = {};
    const results = await Promise.allSettled(endpoints.map(async (name) => {
        data[name] = await getList("/" + name);
        if (name !== "movements" && name !== "transfers") showMetrics(data);
        if (data.movements || data.transfers) showOperations(data);
    }));
    showOperations(data);
    const errors = results.filter((result) => result.status === "rejected");
    showFeedback(message, errors.length
        ? (errors.length < endpoints.length ? "Часть данных недоступна. " : "") + errors[0].reason.message
        : "", "error");
    operations.removeAttribute("aria-busy");
    refresh.disabled = false;
}

refresh.addEventListener("click", loadDashboard);
await loadDashboard();
