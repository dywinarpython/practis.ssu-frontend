document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-dialog]");
    if (trigger) {
        openDialog(trigger);
        return;
    }

    const closeButton = event.target.closest("[data-close]");
    if (closeButton) {
        closeButton.closest("dialog").close();
    }
});

document.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-demo-form]");
    if (!form) {
        return;
    }

    event.preventDefault();
    form.closest("dialog").close();

    const feedback = document.querySelector("[data-feedback]");
    feedback.textContent = "Демонстрационное действие завершено. Данные не изменены.";
    feedback.hidden = false;
});

function openDialog(trigger) {
    const dialog = document.getElementById(trigger.dataset.dialog);
    dialog.querySelector("[data-dialog-title]").textContent = trigger.dataset.title;

    const form = dialog.querySelector("form");
    if (form) {
        form.reset();
        form.querySelector("[type=submit]").textContent = trigger.dataset.submit;

        for (const field of form.querySelectorAll("[data-create-only]")) {
            field.hidden = Boolean(trigger.dataset.record);
            field.querySelector("select").disabled = field.hidden;
        }

        const record = JSON.parse(trigger.dataset.record || "{}");
        for (const [name, value] of Object.entries(record)) {
            form.elements.namedItem(name).value = value;
        }
    }

    if (trigger.dataset.prompt) {
        dialog.querySelector("[data-dialog-prompt]").textContent = trigger.dataset.prompt;
    }
    if (trigger.dataset.template) {
        const template = document.getElementById(trigger.dataset.template);
        dialog.querySelector("[data-dialog-content]").replaceChildren(template.content.cloneNode(true));
    }

    dialog.showModal();
    dialog.querySelector("[data-initial-focus]")?.focus();
}
