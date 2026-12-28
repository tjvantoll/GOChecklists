import { createFileRoute } from "@tanstack/react-router";
import Dex from "../components/Dex";
import DexModes from "../services/DexModes";
import { getChecklistHead } from "../services/seo";

export const Route = createFileRoute("/shadow")({
  head: () => getChecklistHead(DexModes.SHADOW),
  component: () => <Dex pageMode={DexModes.SHADOW} />,
});
