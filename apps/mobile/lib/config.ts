import Constants from "expo-constants";

// Android emulator: 10.0.2.2 maps to host localhost
// Physical device: use your machine LAN IP
const host =
  Constants.expoConfig?.hostUri?.split(":")[0] ||
  Constants.debuggerHost?.split(":")[0] ||
  "localhost";

export const API_URL = `http://${host}:4000/api`;
