import { booksApi, extractCollection } from "/js/api.js";

const booksTableBody = document.querySelector("#books-table-body");
const booksTotal = document.querySelector("#books-total");
const booksConnection = document.querySelector("#books-connection");
const booksConnectionLabel = booksConnection.querySelector(".connection-label");

const addBookButton = document.querySelector("#add-book");
const deleteAllBooksButton = document.querySelector("#delete-all-books");
const booksFeedback = document.querySelector("#books-feedback");

const formDialog = document.querySelector("#book-form-dialog");
const bookForm = document.querySelector("#book-form");
const bookFormTitle = document.querySelector("#book-form-title");
const bookFormError = document.querySelector("#book-form-error");
const saveBookButton = document.querySelector("#save-book-button");

const bookTitleInput = document.querySelector("#book-title");
const bookAuthorInput = document.querySelector("#book-author");
const bookIsbnInput = document.querySelector("#book-isbn");
const bookYearInput = document.querySelector("#book-year");
const bookQuantityInput = document.querySelector("#book-quantity");

const detailsDialog = document.querySelector("#book-details-dialog");

let books = [];
let editingBookId = null;

function setConnection(text, state = "") {
    booksConnectionLabel.textContent = text;

    booksConnection.classList.remove(
        "is-connected",
        "is-error",
        "is-loading"
    );

    if (state) {
        booksConnection.classList.add(state);
    }
}

function showFeedback(message, type = "success") {
    booksFeedback.textContent = message;
    booksFeedback.className = `feedback-message ${type}`;
    booksFeedback.hidden = false;
}

function showFormError(message) {
    bookFormError.textContent = message;
    bookFormError.hidden = false;
}

function clearFormError() {
    bookFormError.textContent = "";
    bookFormError.hidden = true;
}

function createCell(value, className = "") {
    const cell = document.createElement("td");
    cell.textContent = value ?? "—";

    if (className) {
        cell.className = className;
    }

    return cell;
}

function createActionButton(label, action, bookId, className) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.className = `table-action ${className}`;
    button.dataset.action = action;
    button.dataset.id = bookId;

    return button;
}

function showEmptyState(title, description) {
    booksTableBody.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");
    const message = document.createElement("div");

    cell.colSpan = 6;
    message.className = "empty-state";

    const heading = document.createElement("strong");
    heading.textContent = title;

    const details = document.createElement("span");
    details.textContent = description;

    message.append(heading, details);
    cell.append(message);
    row.append(cell);

    booksTableBody.append(row);
}

function renderBooks(data) {
    books = data;
    booksTableBody.replaceChildren();

    booksTotal.textContent = String(books.length);
    deleteAllBooksButton.disabled = books.length === 0;

    if (books.length === 0) {
        showEmptyState(
            "Каталог поки порожній",
            "Додайте першу книгу до бібліотеки."
        );

        return;
    }

    for (const book of books) {
        const row = document.createElement("tr");
        const actionsCell = document.createElement("td");
        const actions = document.createElement("div");

        actions.className = "table-actions";

        actions.append(
            createActionButton("Перегляд", "view", book.id, "action-view"),
            createActionButton("Змінити", "edit", book.id, "action-edit"),
            createActionButton("Видалити", "delete", book.id, "action-delete")
        );

        actionsCell.append(actions);

        row.append(
            createCell(book.title, "book-title"),
            createCell(book.author),
            createCell(book.isbn),
            createCell(book.publicationYear),
            createCell(book.quantity),
            actionsCell
        );

        booksTableBody.append(row);
    }
}

async function loadBooks() {
    setConnection("Завантаження...", "is-loading");

    try {
        const response = await booksApi.getAll();
        const data = extractCollection(response);

        renderBooks(data);
        setConnection("API підключено", "is-connected");
    } catch (error) {
        booksTotal.textContent = "—";
        deleteAllBooksButton.disabled = true;

        showEmptyState(
            "Не вдалося завантажити каталог",
            error.message
        );

        setConnection("Помилка API", "is-error");
    }
}

function openCreateForm() {
    editingBookId = null;
    bookForm.reset();
    clearFormError();

    bookFormTitle.textContent = "Додавання книги";
    saveBookButton.textContent = "Додати книгу";

    formDialog.showModal();
}

async function openEditForm(id) {
    try {
        const book = await booksApi.getById(id);

        editingBookId = book.id;

        bookTitleInput.value = book.title;
        bookAuthorInput.value = book.author;
        bookIsbnInput.value = book.isbn;
        bookYearInput.value = book.publicationYear;
        bookQuantityInput.value = book.quantity;

        bookFormTitle.textContent = "Редагування книги";
        saveBookButton.textContent = "Зберегти зміни";

        clearFormError();
        formDialog.showModal();
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function openBookDetails(id) {
    try {
        const book = await booksApi.getById(id);

        document.querySelector("#book-details-title").textContent = book.title;
        document.querySelector("#book-details-id").textContent = book.id;
        document.querySelector("#book-details-name").textContent = book.title;
        document.querySelector("#book-details-author").textContent = book.author;
        document.querySelector("#book-details-isbn").textContent = book.isbn;
        document.querySelector("#book-details-year").textContent = book.publicationYear;
        document.querySelector("#book-details-quantity").textContent = book.quantity;

        detailsDialog.showModal();
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function deleteBook(id) {
    const book = books.find(item => String(item.id) === String(id));

    if (!book) {
        return;
    }

    const confirmed = window.confirm(
        `Видалити книгу "${book.title}"?`
    );

    if (!confirmed) {
        return;
    }

    try {
        await booksApi.delete(id);
        showFeedback("Книгу успішно видалено. Пов'язані дані оновлено.");
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function deleteAllBooks() {
    const confirmed = window.confirm(
        "Ви дійсно хочете видалити всі книги з каталогу?"
    );

    if (!confirmed) {
        return;
    }

    try {
        await booksApi.deleteAll();
        showFeedback("Усі книги видалено. Дані видач оновлено.");
    } catch (error) {
        showFeedback(error.message, "error");
    }
}

async function saveBook(event) {
    event.preventDefault();
    clearFormError();

    const wasEditing = editingBookId !== null;

    const book = {
        title: bookTitleInput.value.trim(),
        author: bookAuthorInput.value.trim(),
        isbn: bookIsbnInput.value.trim(),
        publicationYear: Number(bookYearInput.value),
        quantity: Number(bookQuantityInput.value)
    };

    saveBookButton.disabled = true;

    try {
        if (wasEditing) {
            await booksApi.update(editingBookId, book);
        } else {
            await booksApi.create(book);
        }

        formDialog.close();

        showFeedback(
            wasEditing
                ? "Дані книги успішно оновлено."
                : "Книгу успішно додано."
        );
    } catch (error) {
        showFormError(error.message);
    } finally {
        saveBookButton.disabled = false;
    }
}

booksTableBody.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const { action, id } = button.dataset;

    if (action === "view") {
        await openBookDetails(id);
    }

    if (action === "edit") {
        await openEditForm(id);
    }

    if (action === "delete") {
        await deleteBook(id);
    }
});

addBookButton.addEventListener("click", openCreateForm);
deleteAllBooksButton.addEventListener("click", deleteAllBooks);
bookForm.addEventListener("submit", saveBook);

document.querySelectorAll("[data-close-form]").forEach(button => {
    button.addEventListener("click", () => formDialog.close());
});

document.querySelectorAll("[data-close-details]").forEach(button => {
    button.addEventListener("click", () => detailsDialog.close());
});

formDialog.addEventListener("close", () => {
    editingBookId = null;
    bookForm.reset();
    clearFormError();
});

window.addEventListener("library:data-changed", loadBooks);

loadBooks();

