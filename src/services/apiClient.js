import { getAccessToken } from "./authStorage";
import { refreshSession } from "./usersApi";

const BOOKS_API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/api/livros";

export const API_BASE_URL = BOOKS_API_URL.replace(/\/livros\/?$/, "");

export async function authorizedRequest(url, options = {}, allowRetry = true) {
  const token = getAccessToken();
  const response = await fetch(url, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  if (response.status === 401 && allowRetry) {
    const refreshed = await refreshSession().catch(() => null);
    if (refreshed?.accessToken) {
      return authorizedRequest(url, options, false);
    }
  }

  if (!response.ok) {
    let message = `Erro na requisição (${response.status})`;
    const data = await response.json().catch(() => null);
    if (data?.error) message = data.error;
    throw new Error(message);
  }

  return response.json();
}
