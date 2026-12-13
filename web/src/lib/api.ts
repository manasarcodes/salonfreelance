import { createSalonApiClient } from "@salon/shared";

const TOKEN_KEY = "salon_atelier_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export const api = createSalonApiClient({
  baseUrl: import.meta.env.VITE_API_URL || "",
  getToken: getStoredToken,
});
