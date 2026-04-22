export interface CheckInInput {
  discordId: string;
  email: string;
}

export interface CheckInPayload {
  name: string;
  discordId: string;
  email: string;
  alias: string;
  checkedInAt: string;
  rowNumber: number;
  extras: Record<string, string>;
}

export interface MatchedAttendee {
  matchedBy: "discordId" | "email";
  payload: CheckInPayload;
  existingUtmToken?: string;
  checkInMetadata: {
    rowNumber: number;
    checkInColumn?: number;
    checkInTimeColumn?: number;
    wasCheckedInBefore: boolean;
  };
}
