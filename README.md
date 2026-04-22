# OFFKAI Check-In

TypeScript + Next.js check-in app for event attendees, hosted on Vercel, using Google Sheets as the source of truth.

## What It Does

- Collects check-in inputs: `Discord ID`, `Email`.
- Requires both `Discord ID` and `Email`.
- Keeps `Name` and `Alias` in the sheet for host-side identity confirmation.
- Verifies the entered data against rows in Google Sheets.
- If matched:
  - Writes `Check In` to `TRUE`.
  - Writes `Check-in Time` in Pacific Time (`America/Los_Angeles`) using 24-hour format.
  - Returns an obfuscated `utm` token.
  - Redirects to:
    - `/thank-you` for first-time check-ins.
    - `/already-checked-in` when the attendee has already checked in before.
- If not matched, shows an error and lets the user retry.

## Stack

- `Next.js` (App Router, TypeScript)
- `@cloudscape-design/components` for form UI
- `googleapis` for Google Sheets read/write
- `Vercel` for hosting

## 1) Install

```bash
npm install
```

## 2) Configure Environment

Copy `.env.example` to `.env.local` and fill in values:

```env
GOOGLE_SHEETS_SPREADSHEET_ID=1IR-RmMaXSAPliKtZyshqC6qygvItJ9lQUDLHUVrmmUk
GOOGLE_SHEETS_WORKSHEET_NAME=Registrations
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY=
NEXT_PUBLIC_EVENT_TITLE=OFFKAI Event Check-In
```

Notes:

- `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` should include escaped line breaks (`\n`) in one line.
- Share the Google Sheet with the service account email.

## 3) Google Sheet Header Contract

Use this exact header row in the sheet tab:

`Name, Discord ID, Email, Alias, Check In, Check-in Time`

Optional extra column:

- `Obfuscated UTM` (if present and valid, the app returns this token as-is).

## 4) Run Locally

```bash
npm run dev
```

Open `http://localhost:3000`.

## Deploy To Vercel

1. Push to your git provider.
2. Import the repo in Vercel.
3. Add the same environment variables in Vercel project settings.
4. Deploy.

## Security Note

The `utm` payload is intentionally obfuscated for transport and UX flow, not cryptographically encrypted. Do not put highly sensitive data in the sheet columns that are returned to the client.
