import { Platform } from "react-native";

export const C = {
  navy: "#0B1F3A",
  navy2: "#132C52",
  primary: "#1E50A2",
  primary700: "#163C7A",
  primary50: "#EAF1FB",
  amber: "#F59E0B",
  amber50: "#FEF3DC",
  amberText: "#FDE7B0",
  bg: "#F4F6FA",
  surface: "#FFFFFF",
  text: "#0F172A",
  text2: "#475569",
  text3: "#64748B",
  border: "#E2E8F0",
  error: "#DC2626",
  error50: "#FEF2F2",
  success: "#15803D",
  success50: "#F0FDF4",
  warning: "#B45309",
  warning50: "#FFFBEB",
  violet: "#6D28D9",
  violet50: "#F3EEFF",
};

export const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "JetBrains Mono, ui-monospace, monospace" });

export const T = {
  h1: { fontSize: 28, lineHeight: 36, fontWeight: "700", color: C.text, letterSpacing: -0.5 },
  h2: { fontSize: 22, lineHeight: 30, fontWeight: "700", color: C.text },
  h3: { fontSize: 17, lineHeight: 24, fontWeight: "600", color: C.text },
  body: { fontSize: 16, lineHeight: 24, color: C.text },
  bodyS: { fontSize: 14, lineHeight: 20, color: C.text2 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "600", color: C.text3, letterSpacing: 0.6, textTransform: "uppercase" },
  button: { fontSize: 16, lineHeight: 24, fontWeight: "600" },
};

export const shadow = {
  shadowColor: "#0F172A",
  shadowOpacity: 0.07,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};
