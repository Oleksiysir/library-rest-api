import {
    loansApi,
    clientsApi,
    booksApi,
    extractCollection
} from "/js/api.js";

const loansSection = document.querySelector("#loans");
const loansCard = loansSection.querySelector(".data-card");
const loansHeader = loansCard.querySelector(".data-card-header");
const loansTableBody = loansSection.querySelector("tbody");
const connection = loansHeader.querySelector(".connection-state");
const loansTotal = document.querySelectorAll(".overview-card .overview-value")[2];

let loans = [];
let clients = [];
let books = [];

const headerActions = document.createElement("div");
headerActions.className = "header-actions";

const addLoanButton = document.createElement("button");
addLoanButton.type = "button";
addLoanButton.className = "btn btn-primary";
addLoanButton.textContent = "+ Видати книгу";

const returnAllButton = document.createElement("button");
returnAllButton.type = "button";
returnAllButton.className = "btn btn-danger";
returnAllButton.textContent = "Повернути всі";

headerActions.append(connection, returnAllButton, addLoanButton);
loansHeader.append(headerActions);

const feedback = document.createElement("div");
feedback.className = "feedback-message";
feedback.hidden = true;
feedback.setAttribute("role", "status");
loansCard.append(feedback);

const formDialog = document.createElement("dialog");
formDialog.className = "app-dialog";

formDialog.innerHTML = `
    <div class="dialog-content">
        <div class="dialog-header">
            <div>
                <div class="dialog-eyebrow">BOOK CIRCULATION</div>
                <h3>Видача книги</h3>
            </div>
            <button class="icon-button" type="button" data-close-loan-form aria-label="Закрити">×</button>
        </div>

        <form id="loan-form">
            <div class="form-grid">
                <label class="form-field full-width">
                    <span>Клієнт</span>
                    <select id="loan-client" required>
                        <option value="">Оберіть клієнта</option>
                    </select>
                </label>

                <label class="form-field full-width">
                    <span>Книга</span>
                    <select id="loan-book" required>
                        <option value="">Оберіть книгу</option>
                    </select>
                </label>
            </div>

            <p class="form-error" id="loan-form-error" role="alert" hidden></p>

            <div class="dialog-actions">
                <button class="btn btn-secondary" type="button" data-close-loan-form>Скасувати</button>
                <button class="btn btn-primary" id="save-loan-button" type="submit">Видати книгу</button>
            </div>
        </form>
    </div>
`;

document.body.append(formDialog);

const detailsDialog = document.createElement("dialog");
detailsDialog.className = "app-dialog";

detailsDialog.innerHTML = `
    <div class="dialog-content">
        <div class="dialog-header">
            <div>
                <div class="dialog-eyebrow">LOAN INFORMATION</div>
                <h3>Інформація про видачу</h3>
            </div>
            <button class="icon-button" type="button" data-close-loan-details aria-label="Закрити">×</button>
        </div>

        <dl class="details-grid">
            <div>
                <dt>ID видачі</dt>
                <dd id="loan-details-id">—</dd>
            </div>
            <div>
                <dt>Клієнт</dt>
                <dd id="loan-details-client">—</dd>
            </div>
            <div>
                <dt>Книга</dt>
                <dd id="loan-details-book">—</dd>
            </div>
            <div>
                <dt>Дата видачі</dt>
                <dd id="loan-details-date">—</dd>
            </div>
        </dl>

        <div class="dialog-actions">
            <button class="btn btn-secondary" type="button" data-close-loan-details>Закрити</button>
        </div>
    </div>
`;

document.body.append(detailsDialog);

const loanForm = document.querySelector("#loan-form");
const clientSelect = document.querySelector("#loan-client");
const bookSelect = document.querySelector("#loan-book");
const loanFormError = document.querySelector("#loan-form-error");
const saveLoanButton = document.querySelector("#save-loan-button");

function setConnection(text, state = "") {
    connection.querySelector(".connection-label")?.remove();

    const label = document.createElement("span");
    label.className = "connection-label";
    label.textContent = text;

    connection.replaceChildren();

    const dot = document.createElement("span");
    dot.className = "connection-dot";

    connection.append(dot, label);

    connection.classList.remove(
        "is-connected",
        "is-error",
        "is-loading"
    );

    if (state) {
        connection.classList.add(state);
    }
}

function showFeedback(message, type = "success") {
    feedback.textContent = message;
    feedback.className = `feedback-message ${type}`;
    feedback.hidden = false;
}

function showFormError(message) {
    loanFormError.textContent = message;
    loanFormError.hidden = false;
}

function clearFormError() {
    loanFormError.textContent = "";
    loanFormError.hidden = true;
}

function createCell(value, className = "") {
    const cell = document.createElement("td");
    cell.textContent = value ?? "—";

    if (className) {
        cell.className = className;
    }

    return cell;
}

function createActionButton(label, action, loanId, className) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.className = `table-action ${className}`;
    button.dataset.action = action;
    button.dataset.id = loanId;

    return button;
}

function showEmptyState(title, description) {
    loansTableBody.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");
    const emptyState = document.createElement("div");

    cell.colSpan = 5;
    emptyState.className = "empty-state";

    const heading = document.createElement("strong");
    heading.textContent = title;

    const details = document.createElement("span");
    details.textContent = description;

    emptyState.append(heading, details);
    cell.append(emptyState);
    row.append(cell);

    loansTableBody.append(row);
}

function getClientName(clientId) {
    const client = clients.find(
        item => String(item.id) === String(clientId)
    );

    return client ? client.name : `Клієнт #${clientId}`;
}

function getBookName(bookId) {
    const book = books.find(
        item => String(item.id) === String(bookId)
    );

    return book ? book.title : `Книга #${bookId}`;
}

function formatDate(value) {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString("uk-UA");
}

function renderLoans(data) {
    loans = data;
    loansTableBody.replaceChildren();

    loansTotal.textContent = String(loans.length);
    returnAllButton.disabled = loans.length === 0;

    if (loans.length === 0) {
        showEmptyState(
            "Активних видач поки немає",
            "Видайте книгу одному з клієнтів бібліотеки."
        );

        return;
    }

    for (const loan of loans) {
        const row = document.createElement("tr");
        const actionsCell = document.createElement("td");
        const actions = document.createElement("div");

        actions.className = "table-actions";

        actions.append(
            createActionButton("Перегляд", "view", loan.id, "action-view"),
            createActionButton("Повернути", "return", loan.id, "action-delete")
        );

        actionsCell.append(actions);

        row.append(
            createCell(loan.id),
            createCell(getClientName(loan.clientId)),
            createCell(getBookName(loan.bookId), "book-title"),
            createCell(formatDate(loan.assignedAt)),
            actionsCell
        );

        loansTableBody.append(row);
    }
}

async function loadLoans() {
    setConnection("Завантаження...", "is-loading");

    try {
        const [
            loansResponse,
            clientsResponse,
            booksResponse
        ] = await Promise.all([
            loansApi.getAll(),
            clientsApi.getAll(),
            booksApi.getAll()
        ]);

        loans = extractCollection(loansResponse);
        clients = extractCollection(clientsResponse);
        books = extractCollection(booksResponse);

        renderLoans(loans);
        setConnection("API підключено", "is-connected");
    } catch (error) {
        loansTotal.textContent = "—";
        returnAllButton.disabled = true;

        showEmptyState(
            "Не вдалося завантажити видачі",
            error.message
        );

        setConnection("Помилка API", "is-error");
    }
}

function populateSelects() {
    clientSelect.replaceChildren();
    bookSelect.replaceChildren();

    const clientPlaceholder = document.createElement("option");
    clientPlaceholder.value = "";
    clientPlaceholder.textContent = "Оберіть клієнта";
    clientPlaceholder.disabled = true;
    clientPlaceholder.selected = true;

    clientSelect.append(clientPlaceholder);

    for (const client of clients) {
        const option = document.createElement("option");

        option.value = client.id;
        option.textContent = `${client.name} (${client.email})`;

        clientSelect.append(option);
    }

    const bookPlaceholder = document.createElement("option");
    bookPlaceholder.value = "";
    bookPlaceholder.textContent = "Оберіть книгу";
    bookPlaceholder.disabled = true;
    bookPlaceholder.selected = true;

    bookSelect.append(bookPlaceholder);

    const availableBooks = books.filter(book => Number(book.quantity) > 0);

    for (const book of availableBooks) {
        const option = document.createElement("option");

        option.value = book.id;
        option.textContent = `${book.title} — доступно: ${book.quantity}`;

        bookSelect.append(option);
    }

    clientSelect.disabled = clients.length === 0;
    bookSelect.disabled = availableBooks.length === 0;

    if (clients.length === 0) {
        clientPlaceholder.textContent = "Спочатку додайте клієнта";
    }

    if (availableBooks.length === 0) {
        bookPlaceholder.textContent = "Немає доступних книг";
    }
}

async function openCreateForm() {
    clearFormError();

    try {
        const [
            clientsResponse,
            booksResponse
        ] = await Promise.all([
            clientsApi.getAll(),
            booksApi.getAll()
        ]);

        clients = extractCollection(clientsResponse);
        books = extractCollection(booksResponse);

        populateSelects();

        formDialog.showModal();
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function openLoanDetails(id) {
    try {
        const loan = await loansApi.getById(id);

        document.querySelector("#loan-details-id").textContent = loan.id;
        document.querySelector("#loan-details-client").textContent =
            getClientName(loan.clientId);

        document.querySelector("#loan-details-book").textContent =
            getBookName(loan.bookId);

        document.querySelector("#loan-details-date").textContent =
            formatDate(loan.assignedAt);

        detailsDialog.showModal();
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function saveLoan(event) {
    event.preventDefault();
    clearFormError();

    const loan = {
        clientId: Number(clientSelect.value),
        bookId: Number(bookSelect.value)
    };

    if (!loan.clientId || !loan.bookId) {
        showFormError("Оберіть клієнта та книгу.");
        return;
    }

    saveLoanButton.disabled = true;

    try {
        await loansApi.assign(loan);

        formDialog.close();
        showFeedback("Книгу успішно видано клієнту.");
    } catch (error) {
        showFormError(error.message);
    } finally {
        saveLoanButton.disabled = false;
    }
}

async function returnLoan(id) {
    const loan = loans.find(
        item => String(item.id) === String(id)
    );

    if (!loan) {
        return;
    }

    const confirmed = window.confirm(
        `Повернути книгу "${getBookName(loan.bookId)}" від клієнта "${getClientName(loan.clientId)}"?`
    );

    if (!confirmed) {
        return;
    }

    try {
        await loansApi.returnBook(id);
        showFeedback("Книгу успішно повернуто до бібліотеки.");
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function returnAllLoans() {
    const confirmed = window.confirm(
        "Повернути всі книги та завершити всі активні видачі?"
    );

    if (!confirmed) {
        return;
    }

    try {
        await loansApi.returnAll();
        showFeedback("Усі книги успішно повернуто до бібліотеки.");
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

loansTableBody.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const { action, id } = button.dataset;

    if (action === "view") {
        await openLoanDetails(id);
    }

    if (action === "return") {
        await returnLoan(id);
    }
});

addLoanButton.addEventListener("click", openCreateForm);
returnAllButton.addEventListener("click", returnAllLoans);
loanForm.addEventListener("submit", saveLoan);

formDialog.querySelectorAll("[data-close-loan-form]").forEach(button => {
    button.addEventListener("click", () => formDialog.close());
});

detailsDialog.querySelectorAll("[data-close-loan-details]").forEach(button => {
    button.addEventListener("click", () => detailsDialog.close());
});

window.addEventListener("library:data-changed", loadLoans);

loadLoans();

