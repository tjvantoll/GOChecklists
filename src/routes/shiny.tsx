import { createFileRoute } from "@tanstack/react-router";
import Dex from "../components/Dex";
import DexModes from "../services/DexModes";
import { getChecklistHead } from "../services/seo";

export const Route = createFileRoute("/shiny")({
  head: () => getChecklistHead(DexModes.SHINY),
  component: () => <Dex pageMode={DexModes.SHINY} />,
});
