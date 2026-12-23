import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";

import Dex from "./Dex";

import DexModes from "../services/DexModes";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({
    to,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
    <a href={to} {...props} />
  ),
}));

test("Test out default rendering", async () => {
  const { findByText } = render(<Dex pageMode={DexModes.DEX} />);
  const text = await findByText(/Bulbasaur/i);
  expect(text).toBeTruthy();
});

test("Checklist title opens a dropdown with every checklist and the current page", () => {
  render(<Dex pageMode={DexModes.SHINY} />);
  const trigger = screen.getByRole("button", { name: "ShinyDex" });
  expect(trigger).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  const menu = screen.getByRole("navigation", { name: "Switch checklist" });

  expect(within(menu).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    "/dex", "/shiny", "/lucky", "/unown", "/shadow",
  ]);
  expect(within(menu).getByRole("link", { name: "ShinyDex" })).toHaveAttribute("aria-current", "page");

  const lucky = within(menu).getByRole("link", { name: "LuckyDex" });
  lucky.focus();
  fireEvent.keyDown(lucky, { key: "Escape" });
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveFocus();

  fireEvent.click(trigger);
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("navigation", { name: "Switch checklist" })).toBeNull();
});
