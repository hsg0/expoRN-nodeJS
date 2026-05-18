import Constants from "expo-constants";
import { Platform } from "react-native";

const DEFAULT_API_URL = "http://localhost:4020";

const getExpoDevHost = () => {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest?.debuggerHost ||
    Constants.manifest2?.extra?.expoClient?.hostUri;

  return hostUri ? String(hostUri).split(":")[0] : "";
};

const normalizeApiUrlForExpo = (apiUrl) => {
  const trimmedApiUrl = String(apiUrl || DEFAULT_API_URL).trim();

  if (
    Platform.OS === "web" ||
    (!trimmedApiUrl.includes("localhost") &&
      !trimmedApiUrl.includes("127.0.0.1"))
  ) {
    return trimmedApiUrl;
  }

  const devHost = getExpoDevHost();

  if (!devHost) {
    return Platform.OS === "android"
      ? trimmedApiUrl.replace(/localhost|127\.0\.0\.1/, "10.0.2.2")
      : trimmedApiUrl;
  }

  return trimmedApiUrl.replace(/localhost|127\.0\.0\.1/, devHost);
};

export const API_BASE_URL = normalizeApiUrlForExpo(
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL
);