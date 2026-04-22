import type { CheckInInput } from "@/lib/checkin";

const toCleanString = (value: unknown): string => {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
};

export const normalizeComparable = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, " ");

export const normalizeEmail = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, "");

export const sanitizeCheckInInput = (value: unknown): CheckInInput => {
  if (typeof value !== "object" || value === null) {
    return {
      discordId: "",
      email: ""
    };
  }

  const body = value as Record<string, unknown>;

  return {
    discordId: toCleanString(body.discordId),
    email: toCleanString(body.email)
  };
};
