"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import ColumnLayout from "@cloudscape-design/components/column-layout";
import Container from "@cloudscape-design/components/container";
import Header from "@cloudscape-design/components/header";
import SpaceBetween from "@cloudscape-design/components/space-between";

import { decodeUtmPayload } from "@/lib/obfuscation";

const renderValue = (value: string): string => (value ? value : "Not provided");

export default function ThankYouClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const utm = searchParams.get("utm");

  const payload = useMemo(() => {
    if (!utm) {
      return null;
    }

    return decodeUtmPayload(utm);
  }, [utm]);

  if (!utm || !payload) {
    return (
      <main className="page-shell">
        <div className="ambient-glow ambient-glow-a" />
        <Container className="glass-panel">
          <SpaceBetween size="l">
            <Header variant="h1">Check-In Confirmation</Header>
            <Alert type="error" header="Invalid confirmation data">
              This link is missing a valid check-in token. Return to the check-in form and submit your
              details again.
            </Alert>
            <Button
              onClick={() => {
                router.push("/");
              }}
            >
              Back To Check-In
            </Button>
          </SpaceBetween>
        </Container>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="ambient-glow ambient-glow-a" />
      <div className="ambient-glow ambient-glow-b" />

      <Container className="glass-panel">
        <SpaceBetween size="l">
          <Header variant="h1" description="You are successfully checked in.">
            Thank You
          </Header>

          <ColumnLayout columns={2} variant="text-grid">
            <Box>
              <Box variant="awsui-key-label">Name</Box>
              <div className="detail-value">{renderValue(payload.name)}</div>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Discord ID</Box>
              <div className="detail-value">{renderValue(payload.discordId)}</div>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Email</Box>
              <div className="detail-value">{renderValue(payload.email)}</div>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Alias</Box>
              <div className="detail-value">{renderValue(payload.alias)}</div>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Checked In At</Box>
              <div className="detail-value">{new Date(payload.checkedInAt).toLocaleString()}</div>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Sheet Row</Box>
              <div className="detail-value">{payload.rowNumber}</div>
            </Box>
          </ColumnLayout>

          {Object.keys(payload.extras).length > 0 ? (
            <SpaceBetween size="xs">
              <Box variant="h3">Additional Details</Box>
              {Object.entries(payload.extras).map(([label, value]) => (
                <Box key={label}>
                  <Box variant="awsui-key-label">{label}</Box>
                  <div className="detail-value">{value}</div>
                </Box>
              ))}
            </SpaceBetween>
          ) : null}

          <Button
            onClick={() => {
              router.push("/");
            }}
          >
            Check In Another Person
          </Button>
        </SpaceBetween>
      </Container>
    </main>
  );
}
