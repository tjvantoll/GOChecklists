import { createFileRoute } from "@tanstack/react-router";
import Dex from "../components/Dex";
import DexModes from "../services/DexModes";
import { getChecklistHead } from "../services/seo";

export const Route = createFileRoute("/dex")({
  head: () => getChecklistHead(DexModes.DEX),
  component: () => <Dex pageMode={DexModes.DEX} />,
});
