import {
    badge, escapeHtml, formatDate, formatMoney, movementLabels, referenceName, statusLabels
} from "./common.js";

export const referenceSections = {
    warehouseId: "warehouses",
    materialValueId: "material-values",
    responsiblePersonId: "responsible-persons",
    fromResponsiblePersonId: "responsible-persons",
    toResponsiblePersonId: "responsible-persons"
};

export const sections = {
    warehouses: {
        addTitle: "Добавить склад",
        editTitle: "Редактировать склад",
        removeTitle: "Удалить склад",
        relations: [],
        status: { ACTIVE: "Активен", DELETED: "Удалён" },
        columns: [["id", "ID"], ["name", "Название"], ["address", "Адрес"], ["status", "Статус"]]
    },
    "material-values": {
        addTitle: "Добавить ценность",
        editTitle: "Редактировать ценность",
        removeTitle: "Списать ценность",
        relations: ["warehouses", "responsible-persons"],
        status: { ACTIVE: "На учёте", DELETED: "Списана" },
        columns: [
            ["id", "ID"], ["name", "Наименование"], ["category", "Категория"], ["cost", "Стоимость"],
            ["condition", "Состояние"], ["warehouseId", "Склад"], ["responsiblePersonId", "Ответственное лицо"],
            ["status", "Статус"]
        ]
    },
    "responsible-persons": {
        addTitle: "Добавить ответственное лицо",
        editTitle: "Редактировать ответственное лицо",
        removeTitle: "Удалить ответственное лицо",
        relations: [],
        status: { ACTIVE: "В учёте", DELETED: "Удалено" },
        columns: [
            ["id", "ID"], ["firstName", "Имя"], ["lastName", "Фамилия"],
            ["position", "Должность"], ["phone", "Телефон"], ["status", "Статус"]
        ]
    },
    movements: {
        addTitle: "Создать перемещение",
        relations: ["material-values", "warehouses"],
        columns: [
            ["materialValueId", "Материальная ценность"], ["warehouseId", "Склад"],
            ["movementType", "Тип операции"], ["date", "Дата"], ["status", "Статус"]
        ]
    },
    transfers: {
        addTitle: "Создать передачу",
        relations: ["material-values", "responsible-persons"],
        columns: [
            ["materialValueId", "Материальная ценность"], ["fromResponsiblePersonId", "Отправитель"],
            ["toResponsiblePersonId", "Получатель"], ["date", "Дата"]
        ]
    }
};

export function fieldText(section, key, record, lists) {
    const value = record[key];
    if (key === "date") return formatDate(value);
    if (key === "cost") return formatMoney(value);
    if (key === "status") return (sections[section].status || statusLabels)[value] ?? value ?? "—";
    if (key === "movementType") return movementLabels[value] ?? value ?? "—";
    if (referenceSections[key]) return referenceName(lists, referenceSections[key], value);
    return value === "" || value == null ? "—" : String(value);
}

export function fieldHtml(section, key, record, lists) {
    const text = fieldText(section, key, record, lists);
    if (key === "status") return badge(record.status, sections[section].status);
    if (key === "cost") return '<span class="money">' + escapeHtml(text) + "</span>";
    if (key === "date" && text !== "—") return '<time datetime="' + escapeHtml(record.date) + '">' + escapeHtml(text) + "</time>";
    return escapeHtml(text);
}
