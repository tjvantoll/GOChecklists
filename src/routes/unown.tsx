import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/unown")({
  beforeLoad: () => { throw redirect({ to: "/dex" }); },
});
