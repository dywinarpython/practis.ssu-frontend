const rubles = new Intl.NumberFormat("ru-RU", {
    style: "currency", currency: "RUB", minimumFractionDigits: 0, maximumFractionDigits: 2
});
const dates = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short" });
const collator = new Intl.Collator("ru", { numeric: true, sensitivity: "base" });

export const statusLabels = {
    ACTIVE: "Активно", DELETED: "Удалено", COMPLETED: "Завершено", IN_PROGRESS: "В процессе"
};
export const movementLabels = { INCOMING: "Поступление", OUTGOING: "Выбытие" };

export function escapeHtml(value) {
    return String(value ?? "—").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

export function formatMoney(value) {
    return value == null || !Number.isFinite(Number(value)) ? "—" : rubles.format(Number(value));
}

export function formatDate(value) {
    const date = new Date(value ?? "");
    return Number.isNaN(date.getTime()) ? "—" : dates.format(date);
}

export function compareValues(left, right) {
    return collator.compare(left ?? "", right ?? "");
}

export function personName(person) {
    return [person.lastName, person.firstName].filter(Boolean).join(" ");
}

export function recordName(section, record) {
    return section === "responsible-persons" ? personName(record) : record.name;
}

export function referenceName(lists, section, id) {
    if (id == null) return "—";
    const item = lists[section]?.get(String(id));
    return (item && recordName(section, item)) || "ID " + id;
}

export function badge(value, labels = statusLabels) {
    return value == null ? "—" : '<span class="status" data-status="' + escapeHtml(value) + '">' +
        escapeHtml(labels[value] ?? value) + "</span>";
}

export function showFeedback(element, message = "", type = "info") {
    element.textContent = message;
    element.dataset.type = type;
    element.hidden = !message;
}

export function stateRow(columnCount, message) {
    return '<tr><td class="empty-state" colspan="' + columnCount + '">' + escapeHtml(message) + "</td></tr>";
}

export function showTable(columns, rows, label) {
    const headings = columns.map((heading) => '<th scope="col">' + escapeHtml(heading) + "</th>").join("");
    const body = rows.map((row) => "<tr>" + row.map((cell) => "<td>" + cell + "</td>").join("") + "</tr>").join("");
    return '<div class="table-responsive table-frame" role="region" tabindex="0" aria-label="' + escapeHtml(label) +
        '"><table class="table"><thead><tr>' + headings + "</tr></thead><tbody>" +
        (body || stateRow(columns.length, "Записей пока нет.")) + "</tbody></table></div>";
}
