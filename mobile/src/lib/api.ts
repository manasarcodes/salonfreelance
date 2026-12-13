import { Platform } from "react-native";
import { createSalonApiClient } from "@salon/shared";
import { getStorageItem, setStorageItem } from "./storage";

export const TOKEN_KEY = "salon_atelier_mobile_token";
export const QUIZ_KEY = "salon_atelier_mobile_quiz";

function getDefaultBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  // Android emulator routes host localhost via 10.0.2.2
  if (Platform.OS === "android") {
    return "http://10.0.2.2:8000";
  }
  return "http://127.0.0.1:8000";
}

export async function getMobileToken(): Promise<string | null> {
  return getStorageItem(TOKEN_KEY);
}

export async function setMobileToken(token: string | null): Promise<void> {
  await setStorageItem(TOKEN_KEY, token);
}

export const mobileApi = createSalonApiClient({
  baseUrl: getDefaultBaseUrl(),
  getToken: getMobileToken,
});
