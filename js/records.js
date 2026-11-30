import { getList, request } from "./api.js";
import {
    compareValues, escapeHtml, recordName, referenceName, showFeedback, showTable, stateRow
} from "./common.js";
import { fieldHtml, fieldText, referenceSections, sections } from "./sections.js";

const section = document.body.dataset.section;
const settings = sections[section];
const path = "/" + section;
const table = document.querySelector("#records-table");
const tableBody = table.tBodies[0];
const listFilters = document.querySelector("[data-list-filters]");
const search = document.querySelector("#search");
const sort = document.querySelector("#list-sort");
const count = document.querySelector("[data-record-count]");
const previous = document.querySelector("[data-action=previous]");
const next = document.querySelector("[data-action=next]");
const addButton = document.querySelector("[data-action=add]");
const refreshButton = document.querySelector("[data-action=refresh]");
const pageMessage = document.querySelector("[data-feedback]");
const editDialog = document.querySelector("#edit-dialog");
const editForm = editDialog.querySelector("form");
const saveMode = document.querySelector("#save-mode");
const viewDialog = document.querySelector("#related-dialog");
const confirmDialog = document.querySelector("#confirm-dialog");

const pageSize = 12;
const lists = {};
let records = [];
let page = 1;
let loaded = false;
let loading;
let saving = false;
let currentView;

function fillOptions(select, options) {
    const placeholder = select.options[0];
    const value = select.value;
    select.replaceChildren(placeholder);
    for (const [key, label] of options) select.add(new Option(label, key));
    if ([...select.options].some((option) => option.value === value)) select.value = value;
}

const filters = [
    ["#filter-category", "category"],
    ["#filter-warehouse", "warehouseId"],
    ["#filter-person", "responsiblePersonId"],
    ["#filter-status", "status"]
].flatMap(([selector, key]) => {
    const select = document.querySelector(selector);
    return select ? [{ select, key }] : [];
});

function updateFilters() {
    for (const { select, key } of filters) {
        const labels = new Map();
        for (const record of records) {
            if (record[key] != null) labels.set(String(record[key]), fieldText(section, key, record, lists));
        }
        fillOptions(select, [...labels].sort((a, b) => compareValues(a[1], b[1])));
    }
}

function rowName(record) {
    return recordName(section, record) ||
        (record.materialValueId != null ? referenceName(lists, "material-values", record.materialValueId) : "ID " + record.id);
}

function actionButton(action, record, label, icon, iconOnly = false) {
    const name = label + ". " + rowName(record) + " (ID " + record.id + ")";
    return '<button type="button" class="btn btn-outline-dark btn-sm" data-action="' + action +
        '" data-id="' + escapeHtml(record.id) + '" title="' + escapeHtml(label) + '" aria-label="' + escapeHtml(name) +
        '"><i class="bi bi-' + icon + '" aria-hidden="true"></i>' + (iconOnly ? "" : "<span>" + label + "</span>") + "</button>";
}

function rowActions(record) {
    const buttons = [actionButton("detail", record, "Открыть запись", "eye", true)];
    const active = record.status !== "DELETED";
    if (section === "warehouses" || (active && section === "responsible-persons")) {
        buttons.push(actionButton("related", record, "Ценности", "list-ul"));
    }
    if (active && section === "material-values") buttons.push(actionButton("history", record, "История", "clock-history"));
    if (active && settings.editTitle) {
        buttons.push(actionButton("edit", record, "Редактировать", "pencil"));
        buttons.push(actionButton("remove", record, section === "material-values" ? "Списать" : "Удалить", "trash"));
    }
    return '<div class="d-flex flex-wrap gap-1">' + buttons.join("") + "</div>";
}

function compareRecords(a, b) {
    switch (sort.value) {
        case "date-new": return compareValues(b.date, a.date) || b.id - a.id;
        case "date-old": return compareValues(a.date, b.date) || a.id - b.id;
        case "name": return compareValues(rowName(a), rowName(b)) || a.id - b.id;
        case "cost": return Number(b.cost) - Number(a.cost) || a.id - b.id;
        default: return a.id - b.id;
    }
}

function renderRows() {
    if (!loaded) return;
    const query = search.value.trim().toLocaleLowerCase("ru");
    const shown = records.filter((record) =>
        filters.every(({ select, key }) => !select.value || String(record[key]) === select.value) &&
        (!query || [String(record.id), ...settings.columns.map(([key]) => fieldText(section, key, record, lists))]
            .join(" ").toLocaleLowerCase("ru").includes(query))
    ).sort(compareRecords);

    const totalPages = Math.max(1, Math.ceil(shown.length / pageSize));
    page = Math.min(page, totalPages);
    const start = (page - 1) * pageSize;
    tableBody.innerHTML = shown.slice(start, start + pageSize).map((record) => {
        const cells = settings.columns.map(([key]) => "<td>" + fieldHtml(section, key, record, lists) + "</td>");
        return "<tr>" + cells.join("") + "<td>" + rowActions(record) + "</td></tr>";
    }).join("") || stateRow(settings.columns.length + 1, records.length ? "По этим условиям записей нет." : "Записей пока нет.");

    count.textContent = shown.length ? (start + 1) + "–" + Math.min(start + pageSize, shown.length) + " из " + shown.length : "0 записей";
    previous.disabled = page <= 1;
    next.disabled = page >= totalPages;
}

function loadPage(includeReferences = true) {
    if (!loading) loading = fetchPage(includeReferences).finally(() => { loading = null; });
    return loading;
}

async function fetchPage(includeReferences) {
    table.setAttribute("aria-busy", "true");
    refreshButton.disabled = true;
    addButton.disabled = true;
    if (!loaded) tableBody.innerHTML = stateRow(settings.columns.length + 1, "Загружаем данные…");

    // Основной список показываем сразу, названия из справочников добавляем по мере загрузки.
    const references = includeReferences ? settings.relations : section === "transfers" ? ["material-values"] : [];
    const names = [section, ...references];
    const results = await Promise.allSettled(names.map(async (name) => {
        const rows = await getList("/" + name);
        lists[name] = new Map(rows.map((record) => [String(record.id), record]));
        if (name === section) {
            records = rows;
            loaded = true;
            table.removeAttribute("aria-busy");
        }
        if (loaded) {
            updateFilters();
            renderRows();
        }
        addButton.disabled = !loaded || settings.relations.some((name) => !lists[name]);
    }));

    let error = "";
    if (results[0].status === "rejected") {
        error = results[0].reason.message;
        if (!loaded) tableBody.innerHTML = stateRow(settings.columns.length + 1, "Не удалось загрузить список.");
    }
    if (!error && results.slice(1).some((result) => result.status === "rejected")) {
        error = "Не удалось обновить связанные справочники. Повторите загрузку.";
    }

    addButton.disabled = !loaded || settings.relations.some((name) => !lists[name]);
    refreshButton.disabled = false;
    table.removeAttribute("aria-busy");
    return error;
}

function openDialog(dialog, title) {
    const view = { dialog };
    currentView = view;
    dialog.querySelector("[data-dialog-title]").textContent = title;
    const message = dialog.querySelector("[data-dialog-message]");
    if (message) showFeedback(message);
    dialog.showModal();
    return view;
}

function isCurrent(view) {
    return currentView === view && view.dialog.open;
}

function resetFieldErrors(form) {
    for (const input of form.querySelectorAll(".is-invalid")) {
        input.classList.remove("is-invalid");
        input.removeAttribute("aria-invalid");
        input.removeAttribute("aria-describedby");
    }
    for (const feedback of form.querySelectorAll("[data-field-error]")) feedback.remove();
}

function showFormError(form, error) {
    const view = form.closest("dialog");
    const messages = [];
    resetFieldErrors(form);
    for (const detail of error.fieldErrors || []) {
        const input = form.elements.namedItem(detail.field);
        if (!(input instanceof HTMLElement) || input.disabled || !input.id) {
            if (detail.message) messages.push(detail.message);
            continue;
        }
        const existing = input.nextElementSibling;
        if (existing?.hasAttribute("data-field-error")) {
            existing.textContent += " " + detail.message;
            continue;
        }
        const hint = document.createElement("div");
        hint.id = input.id + "-error";
        hint.className = "invalid-feedback";
        hint.setAttribute("data-field-error", "");
        hint.textContent = detail.message;
        input.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-describedby", hint.id);
        input.after(hint);
    }
    showFeedback(view.querySelector("[data-dialog-message]"), [error.message, ...messages].join(" "), "error");
}

function formValues(form) {
    const values = {};
    for (const [key, rawValue] of new FormData(form)) {
        const input = form.elements.namedItem(key);
        const value = rawValue.trim();
        if (!value && input.required) {
            const error = new Error("Заполните обязательные поля.");
            error.fieldErrors = [{ field: key, message: "Укажите значение." }];
            throw error;
        }
        if (!value) values[key] = null;
        else if (input.type === "number" || referenceSections[key]) values[key] = Number(value);
        else if (input.type === "datetime-local" && value.length === 16) values[key] = value + ":00";
        else values[key] = value;
    }
    return values;
}

function prepareForm(record) {
    editForm.reset();
    resetFieldErrors(editForm);
    for (const field of editForm.querySelectorAll("[data-create-only]")) {
        field.hidden = Boolean(record);
        field.querySelector("select").disabled = field.hidden;
    }

    const missing = [];
    for (const select of editForm.querySelectorAll("select[name]:not(:disabled)")) {
        const name = referenceSections[select.name];
        if (!name) continue;
        const options = [...(lists[name]?.values() || [])].filter((item) => item.status !== "DELETED")
            .map((item) => [item.id, recordName(name, item) || "ID " + item.id]);
        fillOptions(select, options);
        select.selectedIndex = 0;
        if (select.required && !options.length) missing.push(select.labels[0].textContent);
    }

    if (record) {
        for (const input of editForm.querySelectorAll("[name]:not(:disabled)")) {
            input.value = record[input.name] ?? "";
        }
    }

    if (section === "transfers") updateTransferRecipients();
    if (saveMode) saveMode.closest(".save-mode").hidden = !record;
    const submit = editForm.querySelector("[type=submit]");
    submit.textContent = record ? "Сохранить" : settings.editTitle ? "Добавить" : "Создать";
    submit.disabled = missing.length > 0;
    showFeedback(editForm.querySelector("[data-form-hint]"), missing.length
        ? "Для создания записи сначала заполните связанные справочники. Нет вариантов для полей «" + missing.join("», «") + "»."
        : "");
}

async function openEdit(record) {
    editForm.hidden = true;
    const view = openDialog(editDialog, record ? settings.editTitle : settings.addTitle);
    view.action = record ? "edit" : "add";
    view.id = record?.id;
    const message = editDialog.querySelector("[data-dialog-message]");
    showFeedback(message, record ? "Загружаем запись…" : "");
    try {
        const current = record ? await request(path + "/" + record.id) : null;
        if (!isCurrent(view)) return;
        prepareForm(current);
        view.original = current;
        showFeedback(message);
        editForm.hidden = false;
        editForm.querySelector("[data-initial-focus]")?.focus();
    } catch (error) {
        if (isCurrent(view)) showFeedback(message, error.message, "error");
    }
}

function showRecord(record) {
    const columns = settings.columns.some(([key]) => key === "id") ? settings.columns : [["id", "ID"], ...settings.columns];
    return '<dl class="record-details">' + columns.map(([key, label]) =>
        "<dt>" + escapeHtml(label) + "</dt><dd>" + fieldHtml(section, key, record, lists) + "</dd>"
    ).join("") + "</dl>";
}

function relatedTable(name, entries, keys, title) {
    const columns = sections[name].columns.filter(([key]) => keys.includes(key));
    return "<h3>" + escapeHtml(title) + "</h3>" + showTable(columns.map(([, label]) => label),
        entries.map((entry) => columns.map(([key]) => fieldHtml(name, key, entry, lists))), title);
}

async function openRecord(action, record) {
    const title = action === "history" ? "История ценности" : action === "related" ? "Закреплённые ценности" : "Карточка записи";
    const view = openDialog(viewDialog, title + " · " + rowName(record));
    const content = viewDialog.querySelector("[data-dialog-content]");
    content.textContent = "Загружаем данные…";
    const recordPath = path + "/" + record.id;

    try {
        let markup;
        if (action === "detail") {
            markup = showRecord(await request(recordPath));
        } else if (action === "related") {
            const values = await getList(recordPath + "/material-values");
            markup = relatedTable("material-values", values, ["id", "name", "category", "cost", "status"], "Материальные ценности");
        } else {
            // В истории используются оба связанных маршрута ценности.
            const history = await Promise.allSettled([
                getList(recordPath + "/movements"),
                getList(recordPath + "/transfers")
            ]);
            markup = history.map((result, index) => {
                const name = index === 0 ? "movements" : "transfers";
                const heading = index === 0 ? "Перемещения" : "Передачи";
                return result.status === "fulfilled"
                    ? relatedTable(name, result.value, sections[name].columns.map(([key]) => key).filter((key) => key !== "materialValueId"), heading)
                    : "<h3>" + heading + '</h3><p class="feedback" data-type="error">' + escapeHtml(result.reason.message) + "</p>";
            }).join("");
        }
        if (isCurrent(view)) content.innerHTML = markup;
    } catch (error) {
        if (isCurrent(view)) {
            content.textContent = "";
            showFeedback(viewDialog.querySelector("[data-dialog-message]"), error.message, "error");
        }
    }
}

function confirmRemove(record) {
    const view = openDialog(confirmDialog, settings.removeTitle);
    view.action = "remove";
    view.id = record.id;
    confirmDialog.querySelector("[data-dialog-prompt]").textContent = settings.removeTitle + " «" + rowName(record) + "»?";
}

function changedFields(values, original) {
    const changes = {};
    for (const [key, value] of Object.entries(values)) {
        const previous = original[key] === "" ? null : original[key] ?? null;
        if (value !== previous) changes[key] = value;
    }
    if (!Object.keys(changes).length) throw new Error("Измените хотя бы одно поле.");
    if (changes.phone === null) throw new Error("Чтобы очистить телефон, выберите «Все поля (PUT)».");
    return changes;
}

async function saveRecord(event) {
    event.preventDefault();
    const view = currentView;
    if (saving || !view || !isCurrent(view)) return;
    const form = event.currentTarget;
    const submit = form.querySelector("[type=submit]");
    const label = submit.textContent;
    try {
        resetFieldErrors(form);
        const method = view.action === "remove" ? "DELETE" : view.action === "add" ? "POST" : saveMode.value;
        const values = method === "DELETE" ? undefined : formValues(form);
        if (section === "transfers" && values.fromResponsiblePersonId === values.toResponsiblePersonId) {
            const error = new Error("Выберите другого получателя.");
            error.fieldErrors = [{ field: "toResponsiblePersonId", message: "Получатель совпадает с отправителем." }];
            throw error;
        }
        const body = method === "PATCH" ? changedFields(values, view.original) : values;
        saving = true;
        submit.disabled = true;
        submit.textContent = "Отправляем…";
        for (const button of view.dialog.querySelectorAll("[data-close]")) button.disabled = true;
        showFeedback(view.dialog.querySelector("[data-dialog-message]"));
        await request(view.id == null ? path : path + "/" + view.id, method, body);

        view.dialog.close();
        showFeedback(pageMessage, "Изменения сохранены.", "success");
        if (loading) await loading;
        const refreshError = await loadPage(false);
        if (refreshError) showFeedback(pageMessage, "Изменения сохранены. " + refreshError, "error");
    } catch (error) {
        showFormError(form, error);
    } finally {
        saving = false;
        submit.disabled = false;
        submit.textContent = label;
        for (const button of view.dialog.querySelectorAll("[data-close]")) button.disabled = false;
    }
}

listFilters.addEventListener("input", () => { page = 1; renderRows(); });
previous.addEventListener("click", () => { page--; renderRows(); });
next.addEventListener("click", () => { page++; renderRows(); });
refreshButton.addEventListener("click", async () => showFeedback(pageMessage, await loadPage(), "error"));
addButton.addEventListener("click", () => openEdit());
editForm.addEventListener("submit", saveRecord);
if (confirmDialog) confirmDialog.querySelector("form").addEventListener("submit", saveRecord);

function updateTransferRecipients() {
    const sender = editForm.elements.fromResponsiblePersonId.value;
    const recipient = editForm.elements.toResponsiblePersonId;
    if (sender && recipient.value === sender) recipient.value = "";
    for (const option of recipient.options) {
        option.disabled = Boolean(sender) && option.value === sender;
    }
}

if (section === "transfers") {
    editForm.elements.fromResponsiblePersonId.addEventListener("change", updateTransferRecipients);
    editForm.elements.materialValueId.addEventListener("change", () => {
        const value = lists["material-values"]?.get(editForm.elements.materialValueId.value);
        const sender = editForm.elements.fromResponsiblePersonId;
        sender.value = value?.responsiblePersonId == null ? "" : String(value.responsiblePersonId);
        if (sender.selectedIndex < 0) sender.selectedIndex = 0;
        updateTransferRecipients();
    });
}

table.addEventListener("click", (event) => {
    const button = event.target.closest("[data-id]");
    const record = button && lists[section]?.get(button.dataset.id);
    if (!record || saving) return;
    if (button.dataset.action === "edit") openEdit(record);
    else if (button.dataset.action === "remove") confirmRemove(record);
    else openRecord(button.dataset.action, record);
});

for (const dialog of document.querySelectorAll("dialog")) {
    for (const button of dialog.querySelectorAll("[data-close]")) {
        button.addEventListener("click", () => { if (!saving) dialog.close(); });
    }
    dialog.addEventListener("cancel", (event) => { if (saving) event.preventDefault(); });
}

showFeedback(pageMessage, await loadPage(), "error");
