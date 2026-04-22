import { NextResponse } from "next/server";

import { findMatchingAttendee, writeCheckInMetadata } from "@/lib/googleSheets";
import { decodeUtmPayload, encodeUtmPayload } from "@/lib/obfuscation";
import { sanitizeCheckInInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = sanitizeCheckInInput(body);

    if (!input.discordId || !input.email) {
      return NextResponse.json(
        { ok: false, error: "Discord ID and Email are required." },
        { status: 400 }
      );
    }

    const matchedAttendee = await findMatchingAttendee(input);
    if (!matchedAttendee) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "We could not find a matching sign-up by Discord ID, or by email fallback. Check your Discord ID first, then include the sign-up email and try again."
        },
        { status: 404 }
      );
    }

    await writeCheckInMetadata(matchedAttendee.checkInMetadata);

    const utm =
      matchedAttendee.existingUtmToken &&
      decodeUtmPayload(matchedAttendee.existingUtmToken)
        ? matchedAttendee.existingUtmToken
        : encodeUtmPayload(matchedAttendee.payload);

    return NextResponse.json({
      ok: true,
      utm,
      alreadyCheckedIn: matchedAttendee.checkInMetadata.wasCheckedInBefore,
      matchedBy: matchedAttendee.matchedBy
    });
  } catch (error) {
    console.error("Check-in API error:", error);

    return NextResponse.json(
      {
        ok: false,
        error:
          "Check-in service is temporarily unavailable. Please try again in a minute or contact event staff."
      },
      { status: 500 }
    );
  }
}
