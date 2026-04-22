import { Suspense } from "react";
import Box from "@cloudscape-design/components/box";
import Container from "@cloudscape-design/components/container";

import AlreadyCheckedInClient from "@/app/already-checked-in/already-checked-in-client";

const Fallback = () => (
  <main className="page-shell">
    <div className="ambient-glow ambient-glow-a" />
    <Container className="glass-panel">
      <Box variant="h2">Loading status...</Box>
    </Container>
  </main>
);

export default function AlreadyCheckedInPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <AlreadyCheckedInClient />
    </Suspense>
  );
}

