import { clientsApi, extractCollection } from "/js/api.js";

const clientsTableBody = document.querySelector("#clients-table-body");
const clientsTotal = document.querySelector("#clients-total");
const clientsConnection = document.querySelector("#clients-connection");
const clientsConnectionLabel = clientsConnection.querySelector(".connection-label");

const addClientButton = document.querySelector("#add-client");
const deleteAllClientsButton = document.querySelector("#delete-all-clients");
const clientsFeedback = document.querySelector("#clients-feedback");

const formDialog = document.querySelector("#client-form-dialog");
const clientForm = document.querySelector("#client-form");
const clientFormTitle = document.querySelector("#client-form-title");
const clientFormError = document.querySelector("#client-form-error");
const saveClientButton = document.querySelector("#save-client-button");

const clientNameInput = document.querySelector("#client-name");
const clientEmailInput = document.querySelector("#client-email");

const detailsDialog = document.querySelector("#client-details-dialog");
const clientBooksDialog = document.querySelector("#client-books-dialog");
const clientBooksTableBody = document.querySelector("#client-books-table-body");
const clientBooksTitle = document.querySelector("#client-books-title");

let clients = [];

let editingClientId = null;

function setConnection(text, state = "") {
    clientsConnectionLabel.textContent = text;

    clientsConnection.classList.remove(
        "is-connected",
        "is-error",
        "is-loading"
    );

    if (state) {
        clientsConnection.classList.add(state);
    }
}

function showFeedback(message, type = "success") {
    clientsFeedback.textContent = message;
    clientsFeedback.className = `feedback-message ${type}`;
    clientsFeedback.hidden = false;
}

function showFormError(message) {
    clientFormError.textContent = message;
    clientFormError.hidden = false;
}

function clearFormError() {
    clientFormError.textContent = "";
    clientFormError.hidden = true;
}

function createCell(value, className = "") {
    const cell = document.createElement("td");
    cell.textContent = value ?? "—";

    if (className) {
        cell.className = className;
    }

    return cell;
}

function createActionButton(label, action, clientId, className) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.className = `table-action ${className}`;
    button.dataset.action = action;
    button.dataset.id = clientId;

    return button;
}

function showEmptyState(title, description) {
    clientsTableBody.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");
    const message = document.createElement("div");

    cell.colSpan = 4;
    message.className = "empty-state";

    const heading = document.createElement("strong");
    heading.textContent = title;

    const details = document.createElement("span");
    details.textContent = description;

    message.append(heading, details);
    cell.append(message);
    row.append(cell);

    clientsTableBody.append(row);
}

function renderClients(data) {
    clients = data;
    clientsTableBody.replaceChildren();

    clientsTotal.textContent = String(clients.length);
    deleteAllClientsButton.disabled = clients.length === 0;

    if (clients.length === 0) {
        showEmptyState(
            "Список клієнтів поки порожній",
            "Додайте першого клієнта до бібліотеки."
        );

        return;
    }

    for (const client of clients) {
        const row = document.createElement("tr");
        const actionsCell = document.createElement("td");
        const actions = document.createElement("div");

        actions.className = "table-actions";

        actions.append(
            createActionButton("Перегляд", "view", client.id, "action-view"),
            createActionButton("Книги", "books", client.id, "action-books"),
            createActionButton("Змінити", "edit", client.id, "action-edit"),
            createActionButton("Видалити", "delete", client.id, "action-delete")
        );

        actionsCell.append(actions);

        row.append(
            createCell(client.id),
            createCell(client.name, "book-title"),
            createCell(client.email),
            actionsCell
        );

        clientsTableBody.append(row);
    }
}

async function loadClients() {
    setConnection("Завантаження...", "is-loading");

    try {
        const response = await clientsApi.getAll();
        const data = extractCollection(response);

        renderClients(data);
        setConnection("API підключено", "is-connected");
    } catch (error) {
        clientsTotal.textContent = "—";
        deleteAllClientsButton.disabled = true;

        showEmptyState(
            "Не вдалося завантажити клієнтів",
            error.message
        );

        setConnection("Помилка API", "is-error");
    }
}

function openCreateForm() {
    editingClientId = null;
    clientForm.reset();
    clearFormError();

    clientFormTitle.textContent = "Додавання клієнта";
    saveClientButton.textContent = "Додати клієнта";

    formDialog.showModal();
}

async function openEditForm(id) {
    try {
        const client = await clientsApi.getById(id);

        editingClientId = client.id;

        clientNameInput.value = client.name;
        clientEmailInput.value = client.email;

        clientFormTitle.textContent = "Редагування клієнта";
        saveClientButton.textContent = "Зберегти зміни";

        clearFormError();
        formDialog.showModal();
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function openClientDetails(id) {
    try {
        const client = await clientsApi.getById(id);

        document.querySelector("#client-details-id").textContent = client.id;
        document.querySelector("#client-details-name").textContent = client.name;
        document.querySelector("#client-details-email").textContent = client.email;

        detailsDialog.showModal();
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

function renderClientBooks(books) {
    clientBooksTableBody.replaceChildren();

    if (books.length === 0) {
        const row = document.createElement("tr");
        const cell = createCell(
            "У цього клієнта поки немає книг.",
            "empty-books-message"
        );

        cell.colSpan = 4;
        row.append(cell);
        clientBooksTableBody.append(row);

        return;
    }

    for (const book of books) {
        const row = document.createElement("tr");

        row.append(
            createCell(book.title, "book-title"),
            createCell(book.author),
            createCell(book.publicationYear),
            createCell(book.quantity)
        );

        clientBooksTableBody.append(row);
    }
}

async function openClientBooks(id) {
    try {
        const client = clients.find(
            item => String(item.id) === String(id)
        );

        clientBooksTitle.textContent = client
            ? `Книги клієнта: ${client.name}`
            : `Книги клієнта №${id}`;

        const response = await clientsApi.getBooks(id);
        const books = extractCollection(response);

        renderClientBooks(books);
        clientBooksDialog.showModal();
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function deleteClient(id) {
    const client = clients.find(
        item => String(item.id) === String(id)
    );

    if (!client) {
        return;
    }

    const confirmed = window.confirm(
        `Видалити клієнта "${client.name}"?`
    );

    if (!confirmed) {
        return;
    }

    try {
        await clientsApi.delete(id);

        showFeedback(
            "Клієнта успішно видалено. Каталог та видачі оновлено."
        );
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function deleteAllClients() {
    const confirmed = window.confirm(
        "Ви дійсно хочете видалити всіх клієнтів?"
    );

    if (!confirmed) {
        return;
    }

    try {
        await clientsApi.deleteAll();

        showFeedback(
            "Усі клієнти видалені. Каталог та видачі оновлено."
        );
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function saveClient(event) {
    event.preventDefault();
    clearFormError();

    const wasEditing = editingClientId !== null;

    const client = {
        name: clientNameInput.value.trim(),
        email: clientEmailInput.value.trim()
    };

    saveClientButton.disabled = true;

    try {
        if (wasEditing) {
            await clientsApi.update(editingClientId, client);
        } else {
            await clientsApi.create(client);
        }

        formDialog.close();

        showFeedback(
            wasEditing
                ? "Дані клієнта успішно оновлено."
                : "Клієнта успішно додано."
        );
    } catch (error) {
        showFormError(error.message);
    } finally {
        saveClientButton.disabled = false;
    }
}

clientsTableBody.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const { action, id } = button.dataset;

    if (action === "view") {
        await openClientDetails(id);
    }

    if (action === "books") {
        await openClientBooks(id);
    }

    if (action === "edit") {
        await openEditForm(id);
    }

    if (action === "delete") {
        await deleteClient(id);
    }
});

addClientButton.addEventListener("click", openCreateForm);
deleteAllClientsButton.addEventListener("click", deleteAllClients);
clientForm.addEventListener("submit", saveClient);

document.querySelectorAll("[data-close-client-form]").forEach(button => {
    button.addEventListener("click", () => formDialog.close());
});

document.querySelectorAll("[data-close-client-details]").forEach(button => {
    button.addEventListener("click", () => detailsDialog.close());
});

document.querySelectorAll("[data-close-client-books]").forEach(button => {
    button.addEventListener("click", () => clientBooksDialog.close());
});

formDialog.addEventListener("close", () => {
    editingClientId = null;
    clientForm.reset();
    clearFormError();
});

window.addEventListener("library:data-changed", loadClients);

loadClients();

