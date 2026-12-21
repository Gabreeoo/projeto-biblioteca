import { authorizedRequest } from "./apiClient";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/api/livros";

export function getBooks() {
  return authorizedRequest(API_URL);
}

export function getFeedBooks() {
  return authorizedRequest(`${API_URL}/feed`);
}

export function createBook(bookData) {
  return authorizedRequest(API_URL, {
    method: "POST",
    body: JSON.stringify(bookData),
  });
}

export function updateBook(id, bookData) {
  return authorizedRequest(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(bookData),
  });
}

export function deleteBook(id) {
  return authorizedRequest(`${API_URL}/${id}`, {
    method: "DELETE",
  });
}
