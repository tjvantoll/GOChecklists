import { createFileRoute } from "@tanstack/react-router";
import Home from "../components/Home";
import { getHomeHead } from "../services/seo";

export const Route = createFileRoute("/")({
  head: getHomeHead,
  component: Home,
});
