"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@cloudscape-design/components/alert";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import FormField from "@cloudscape-design/components/form-field";
import Header from "@cloudscape-design/components/header";
import Input from "@cloudscape-design/components/input";
import SpaceBetween from "@cloudscape-design/components/space-between";

type FormData = {
  discordId: string;
  email: string;
};

const initialState: FormData = {
  discordId: "",
  email: ""
};

const sanitizeOnInput = (value: string): string => value.replace(/\s+/g, " ").trimStart();

export default function HomePage() {
  const router = useRouter();
  const eventTitle = process.env.NEXT_PUBLIC_EVENT_TITLE || "OFFKAI Event Check-In";

  const [formData, setFormData] = useState<FormData>(initialState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const discordIdMissing = useMemo(() => !formData.discordId.trim(), [formData.discordId]);
  const emailMissing = useMemo(() => !formData.email.trim(), [formData.email]);

  const updateField = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: sanitizeOnInput(value)
    }));
  };

  const submitCheckIn = async () => {
    if (isSubmitting || discordIdMissing || emailMissing) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/check-in", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });

      const result = (await response.json()) as {
        ok: boolean;
        utm?: string;
        alreadyCheckedIn?: boolean;
        error?: string;
      };

      if (!response.ok || !result.ok || !result.utm) {
        setErrorMessage(
          result.error ||
            "Unable to verify your details. Please check your info and try again."
        );
        return;
      }

      if (result.alreadyCheckedIn) {
        router.push(`/already-checked-in?utm=${encodeURIComponent(result.utm)}`);
        return;
      }

      router.push(`/thank-you?utm=${encodeURIComponent(result.utm)}`);
    } catch {
      setErrorMessage("Network issue while verifying your details. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="page-shell checkin-page-shell">
      <div className="ambient-glow ambient-glow-a" />
      <div className="ambient-glow ambient-glow-b" />

      <div className="checkin-layout">
        <header className="media-skeleton" aria-hidden="true" />

        <Container className="glass-panel checkin-panel">
          <div className="checkin-content">
            <SpaceBetween size="l">
              <Header variant="h1">{eventTitle}</Header>

              {errorMessage ? <Alert type="error">{errorMessage}</Alert> : null}

              <SpaceBetween size="m">
                <FormField
                  label="Discord ID"
                  description="Required. Enter the same Discord ID used during sign-up."
                >
                  <Input
                    value={formData.discordId}
                    onChange={({ detail }) => updateField("discordId", detail.value)}
                    placeholder="username or username#1234"
                  />
                </FormField>

                <FormField
                  label="Email"
                  description="Required. Used if Discord ID does not match a record."
                >
                  <Input
                    value={formData.email}
                    onChange={({ detail }) => updateField("email", detail.value)}
                    placeholder="you@example.com"
                  />
                </FormField>

                <div className="submit-row">
                  <Button
                    variant="primary"
                    onClick={() => {
                      void submitCheckIn();
                    }}
                    disabled={discordIdMissing || emailMissing || isSubmitting}
                    loading={isSubmitting}
                    fullWidth
                  >
                    Check In
                  </Button>
                </div>
              </SpaceBetween>
            </SpaceBetween>
          </div>
        </Container>
      </div>
    </main>
  );
}
