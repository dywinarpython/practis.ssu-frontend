import { API_BASE_URL } from "./config.js";

export async function request(path, method = "GET", body) {
    const options = {
        method,
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(20000)
    };
    if (body !== undefined) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(API_BASE_URL + path, options);
    } catch (error) {
        const message = error.name === "TimeoutError"
            ? "Сервер не ответил вовремя. Обновите список перед повторной попыткой."
            : "Не удалось связаться с API. Проверьте соединение и настройки запуска frontend.";
        throw new Error(message);
    }

    if (response.status === 204) return null;

    const isJson = (response.headers.get("content-type") || "").includes("json");
    const result = isJson ? await response.json().catch(() => null) : null;
    if (!response.ok) {
        const fallback = response.status === 502 || response.status === 504
            ? "Railway API временно недоступен."
            : response.status === 404 && !isJson
                ? "Маршрут API недоступен. Запустите frontend через Nginx."
                : "Ошибка HTTP " + response.status + ".";
        const error = new Error(result?.message || result?.detail || fallback);
        error.status = response.status;
        error.fieldErrors = Array.isArray(result?.fieldErrors) ? result.fieldErrors : [];
        throw error;
    }
    if (result == null) throw new Error("API вернул ответ в неожиданном формате.");
    return result;
}

export async function getList(path) {
    const rows = await request(path);
    if (!Array.isArray(rows)) throw new Error("API вернул неожиданный формат списка.");
    return rows;
}
