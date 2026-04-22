import { Suspense } from "react";
import Box from "@cloudscape-design/components/box";
import Container from "@cloudscape-design/components/container";

import ThankYouClient from "@/app/thank-you/thank-you-client";

const Fallback = () => (
  <main className="page-shell">
    <div className="ambient-glow ambient-glow-a" />
    <Container className="glass-panel">
      <Box variant="h2">Loading confirmation...</Box>
    </Container>
  </main>
);

export default function ThankYouPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <ThankYouClient />
    </Suspense>
  );
}

