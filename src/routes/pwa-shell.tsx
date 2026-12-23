import { createFileRoute, redirect } from "@tanstack/react-router";

// The SPA shell is prerendered on this internal route so none of the actual
// checklist routes are mistaken for already-rendered content during hydration.
export const Route = createFileRoute("/pwa-shell")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
