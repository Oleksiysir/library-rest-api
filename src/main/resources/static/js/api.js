const API_BASE = "/api/v1";

function readMessage(value) {
    if (typeof value === "string") {
        return value.trim() || null;
    }

    if (Array.isArray(value)) {
        return value.map(readMessage).filter(Boolean).join("\n") || null;
    }

    if (value && typeof value === "object") {
        const keys = [
            "message",
            "detail",
            "title",
            "description",
            "errorMessage",
            "error"
        ];

        for (const key of keys) {
            const message = readMessage(value[key]);

            if (message) {
                return message;
            }
        }
    }

    return null;
}

function getErrorMessage(data, status, statusText) {
    if (typeof data === "string") {
        const trimmed = data.trim();

        if (!trimmed) {
            return `Сервер повернув помилку ${status} ${statusText}.`;
        }

        try {
            return getErrorMessage(
                JSON.parse(trimmed),
                status,
                statusText
            );
        } catch {
            return trimmed;
        }
    }

    const validationErrors = data?.validationErrors ?? data?.errors;

    if (validationErrors) {
        const messages = Object.entries(validationErrors)
            .map(([field, errors]) => {
                const message = readMessage(errors);
                return message ? `${field}: ${message}` : null;
            })
            .filter(Boolean);

        if (messages.length > 0) {
            return messages.join("\n");
        }
    }

    return readMessage(data) ??
        `Сервер повернув помилку ${status} ${statusText}.`;
}

export async function apiRequest(path, options = {}) {
    const method = (options.method ?? "GET").toUpperCase();
    const headers = new Headers(options.headers ?? {});

    headers.set("Accept", "application/hal+json, application/json");

    if (options.body !== undefined) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        method,
        headers
    });

    let data = null;

    if (response.status !== 204) {
        const responseText = await response.text();
        const contentType = response.headers.get("Content-Type") ?? "";

        if (responseText && contentType.includes("json")) {
            try {
                data = JSON.parse(responseText);
            } catch {
                data = responseText;
            }
        } else {
            data = responseText;
        }
    }

    if (!response.ok) {
        const error = new Error(
            getErrorMessage(data, response.status, response.statusText)
        );

        error.status = response.status;
        error.response = data;

        throw error;
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        window.dispatchEvent(
            new CustomEvent("library:data-changed", {
                detail: {
                    method,
                    path
                }
            })
        );
    }

    return data;
}

export function extractCollection(response) {
    if (Array.isArray(response)) {
        return response;
    }

    const embedded = response?._embedded;

    if (!embedded) {
        return [];
    }

    return Object.values(embedded).find(Array.isArray) ?? [];
}

export const booksApi = {
    getAll() {
        return apiRequest("/books");
    },

    getById(id) {
        return apiRequest(`/books/${encodeURIComponent(id)}`);
    },

    create(book) {
        return apiRequest("/books", {
            method: "POST",
            body: JSON.stringify(book)
        });
    },

    update(id, book) {
        return apiRequest(`/books/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(book)
        });
    },

    delete(id) {
        return apiRequest(`/books/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
    },

    deleteAll() {
        return apiRequest("/books", {
            method: "DELETE"
        });
    }
};

export const clientsApi = {
    getAll() {
        return apiRequest("/clients");
    },

    getById(id) {
        return apiRequest(`/clients/${encodeURIComponent(id)}`);
    },

    create(client) {
        return apiRequest("/clients", {
            method: "POST",
            body: JSON.stringify(client)
        });
    },

    update(id, client) {
        return apiRequest(`/clients/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(client)
        });
    },

    delete(id) {
        return apiRequest(`/clients/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
    },

    deleteAll() {
        return apiRequest("/clients", {
            method: "DELETE"
        });
    },

    getBooks(id) {
        return apiRequest(`/clients/${encodeURIComponent(id)}/books`);
    }
};

export const loansApi = {
    getAll() {
        return apiRequest("/loans");
    },

    getById(id) {
        return apiRequest(`/loans/${encodeURIComponent(id)}`);
    },

    assign(loan) {
        return apiRequest("/loans", {
            method: "POST",
            body: JSON.stringify(loan)
        });
    },

    returnBook(id) {
        return apiRequest(`/loans/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
    },

    returnAll() {
        return apiRequest("/loans", {
            method: "DELETE"
        });
    }
};

