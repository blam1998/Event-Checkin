import type { CheckInPayload } from "@/lib/checkin";

const MARKER = "offkai-v1";

const toBase64Url = (value: string): string => {
  if (typeof window === "undefined") {
    return Buffer.from(value, "utf8").toString("base64url");
  }

  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
};

const fromBase64Url = (value: string): string => {
  if (typeof window === "undefined") {
    return Buffer.from(value, "base64url").toString("utf8");
  }

  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(paddingLength);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

  return new TextDecoder().decode(bytes);
};

export const encodeUtmPayload = (payload: CheckInPayload): string => {
  const serialized = JSON.stringify(payload);
  const marked = `${MARKER}:${serialized}`;
  const reversed = marked.split("").reverse().join("");

  return toBase64Url(reversed);
};

export const decodeUtmPayload = (token: string): CheckInPayload | null => {
  try {
    const reversed = fromBase64Url(token);
    const marked = reversed.split("").reverse().join("");

    if (!marked.startsWith(`${MARKER}:`)) {
      return null;
    }

    const payload = JSON.parse(marked.slice(MARKER.length + 1)) as CheckInPayload;
    if (typeof payload !== "object" || payload === null) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
};

