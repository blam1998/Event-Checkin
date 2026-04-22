import { google } from "googleapis";

import type { CheckInInput, MatchedAttendee } from "@/lib/checkin";
import { normalizeComparable, normalizeEmail } from "@/lib/validation";

const FIELD_ALIASES = {
  name: ["name", "full name"],
  discordId: ["discord id", "discord", "discord handle", "discord username", "discord tag"],
  email: ["email", "email address", "e-mail"],
  alias: ["alias", "alias (if any)", "nickname"],
  checkIn: ["check in", "check-in", "checked in", "checked_in"],
  checkInTime: ["check-in time", "check in time", "checked in at", "check_in_time"],
  utmToken: ["obfuscated utm", "utm token", "utm_token", "encoded utm", "utm"]
} as const;

interface ValidationFieldIndexes {
  name: number;
  discordId: number;
  email: number;
  alias: number;
}

interface SheetIndexes extends ValidationFieldIndexes {
  checkIn: number;
  checkInTime: number;
  utmToken: number;
}

const PACIFIC_TIME_ZONE = "America/Los_Angeles";

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const createSheetsClient = async () => {
  const email = requireEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  const privateKey = requireEnv("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY").replace(/\\n/g, "\n");

  const auth = new google.auth.JWT({
    email,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"]
  });

  await auth.authorize();

  return google.sheets({ version: "v4", auth });
};

const findHeaderIndex = (headers: string[], aliases: readonly string[]): number => {
  const aliasSet = new Set(aliases.map(normalizeComparable));
  return headers.findIndex((header) => aliasSet.has(normalizeComparable(header)));
};

const isCheckedInValue = (value: string): boolean => {
  const normalized = normalizeComparable(value);
  return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "y";
};

const getCell = (row: string[], index: number): string => {
  if (index < 0) {
    return "";
  }

  return (row[index] ?? "").toString().trim();
};

const formatPacificMilitaryTimestamp = (date: Date): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: PACIFIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).formatToParts(date);

  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((value) => value.type === type)?.value ?? "";

  const year = part("year");
  const month = part("month");
  const day = part("day");
  const hour = part("hour");
  const minute = part("minute");
  const second = part("second");

  const timeZoneName =
    new Intl.DateTimeFormat("en-US", {
      timeZone: PACIFIC_TIME_ZONE,
      timeZoneName: "short"
    })
      .formatToParts(date)
      .find((value) => value.type === "timeZoneName")
      ?.value ?? "PT";

  return `${year}-${month}-${day} ${hour}:${minute}:${second} ${timeZoneName}`;
};

const toA1Column = (columnIndex: number): string => {
  let value = columnIndex + 1;
  let column = "";

  while (value > 0) {
    const remainder = (value - 1) % 26;
    column = String.fromCharCode(65 + remainder) + column;
    value = Math.floor((value - 1) / 26);
  }

  return column;
};

const findMatchRowIndexByDiscordId = (
  rows: string[][],
  indexes: ValidationFieldIndexes,
  discordId: string
): number => {
  const normalizedDiscordId = normalizeComparable(discordId);
  if (!normalizedDiscordId) {
    return -1;
  }

  for (let i = 1; i < rows.length; i += 1) {
    const rowDiscordId = normalizeComparable(getCell(rows[i], indexes.discordId));
    if (rowDiscordId && rowDiscordId === normalizedDiscordId) {
      return i;
    }
  }

  return -1;
};

const findMatchRowIndexByEmail = (
  rows: string[][],
  indexes: ValidationFieldIndexes,
  email: string
): number => {
  if (indexes.email < 0) {
    return -1;
  }

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return -1;
  }

  for (let i = 1; i < rows.length; i += 1) {
    const rowEmail = normalizeEmail(getCell(rows[i], indexes.email));
    if (rowEmail && rowEmail === normalizedEmail) {
      return i;
    }
  }

  return -1;
};

const collectExtras = (headers: string[], row: string[], trackedIndexes: number[]): Record<string, string> => {
  const trackedSet = new Set(trackedIndexes.filter((value) => value >= 0));
  const extras: Record<string, string> = {};

  headers.forEach((header, index) => {
    if (!header || trackedSet.has(index)) {
      return;
    }

    const value = getCell(row, index);
    if (!value) {
      return;
    }

    extras[header] = value;
  });

  return extras;
};

const buildHeaderIndexes = (headers: string[]): SheetIndexes => {
  return {
    name: findHeaderIndex(headers, FIELD_ALIASES.name),
    discordId: findHeaderIndex(headers, FIELD_ALIASES.discordId),
    email: findHeaderIndex(headers, FIELD_ALIASES.email),
    alias: findHeaderIndex(headers, FIELD_ALIASES.alias),
    checkIn: findHeaderIndex(headers, FIELD_ALIASES.checkIn),
    checkInTime: findHeaderIndex(headers, FIELD_ALIASES.checkInTime),
    utmToken: findHeaderIndex(headers, FIELD_ALIASES.utmToken)
  };
};

export const findMatchingAttendee = async (input: CheckInInput): Promise<MatchedAttendee | null> => {
  const spreadsheetId = requireEnv("GOOGLE_SHEETS_SPREADSHEET_ID");
  const worksheetName = requireEnv("GOOGLE_SHEETS_WORKSHEET_NAME");
  const sheets = await createSheetsClient();

  const valuesResponse = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${worksheetName}!A1:ZZ`
  });

  const rows = (valuesResponse.data.values ?? []) as string[][];
  if (rows.length < 2) {
    return null;
  }

  const headers = rows[0].map((value) => value?.toString().trim() ?? "");
  const indexes = buildHeaderIndexes(headers);

  if (indexes.discordId < 0) {
    throw new Error(
      'Could not find a "Discord ID" column in your sheet. Add a header like "Discord ID".'
    );
  }

  if (indexes.checkIn < 0 || indexes.checkInTime < 0) {
    throw new Error(
      'Missing required "Check In" and/or "Check-in Time" columns. Expected headers: Name, Discord ID, Email, Alias, Check In, Check-in Time.'
    );
  }

  const discordMatchedRowIndex = findMatchRowIndexByDiscordId(rows, indexes, input.discordId);
  const emailMatchedRowIndex =
    discordMatchedRowIndex < 0
      ? findMatchRowIndexByEmail(rows, indexes, input.email)
      : -1;

  const matchedBy = discordMatchedRowIndex >= 0 ? "discordId" : emailMatchedRowIndex >= 0 ? "email" : null;
  const matchedRowIndex = discordMatchedRowIndex >= 0 ? discordMatchedRowIndex : emailMatchedRowIndex;

  if (matchedRowIndex < 0 || matchedBy === null) {
    return null;
  }

  const row = rows[matchedRowIndex];
  const rowNumber = matchedRowIndex + 1;
  const existingUtmToken = getCell(row, indexes.utmToken);
  const payload = {
    name: getCell(row, indexes.name),
    discordId: getCell(row, indexes.discordId),
    email: getCell(row, indexes.email),
    alias: getCell(row, indexes.alias),
    checkedInAt: new Date().toISOString(),
    rowNumber,
    extras: collectExtras(headers, row, [
      indexes.name,
      indexes.discordId,
      indexes.email,
      indexes.alias,
      indexes.checkIn,
      indexes.checkInTime,
      indexes.utmToken
    ])
  };

  return {
    matchedBy,
    payload,
    existingUtmToken: existingUtmToken || undefined,
    checkInMetadata: {
      rowNumber,
      checkInColumn: indexes.checkIn >= 0 ? indexes.checkIn : undefined,
      checkInTimeColumn: indexes.checkInTime >= 0 ? indexes.checkInTime : undefined,
      wasCheckedInBefore: isCheckedInValue(getCell(row, indexes.checkIn))
    }
  };
};

export const writeCheckInMetadata = async (metadata: MatchedAttendee["checkInMetadata"]): Promise<void> => {
  const spreadsheetId = requireEnv("GOOGLE_SHEETS_SPREADSHEET_ID");
  const worksheetName = requireEnv("GOOGLE_SHEETS_WORKSHEET_NAME");

  const updates: Array<{ range: string; values: string[][] }> = [];
  const checkInTime = formatPacificMilitaryTimestamp(new Date());

  if (typeof metadata.checkInColumn === "number") {
    updates.push({
      range: `${worksheetName}!${toA1Column(metadata.checkInColumn)}${metadata.rowNumber}`,
      values: [["TRUE"]]
    });
  }

  if (typeof metadata.checkInTimeColumn === "number") {
    updates.push({
      range: `${worksheetName}!${toA1Column(metadata.checkInTimeColumn)}${metadata.rowNumber}`,
      values: [[checkInTime]]
    });
  }

  if (updates.length === 0) {
    return;
  }

  const sheets = await createSheetsClient();
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: updates
    }
  });
};
