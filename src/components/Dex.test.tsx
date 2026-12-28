import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { AnchorHTMLAttributes } from "react";

import Dex from "./Dex";
import styles from "./Dex.module.css";

import DexModes from "../services/DexModes";
import SortModes from "../services/SortModes";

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

test("The prerendered checklist stays hidden until saved progress and sorting are restored", () => {
  localStorage.setItem("unown", JSON.stringify(["A"]));
  localStorage.setItem("sortOrder-unown", SortModes.CHECKED);
  try {
    const html = renderToString(<Dex pageMode={DexModes.UNOWN} />);
    const page = new DOMParser().parseFromString(html, "text/html");
    const cards = page.querySelectorAll('[role="button"][aria-pressed="false"]');
    expect(cards).toHaveLength(28);
    expect(Array.from(cards).every((card) => card.closest("[hidden]"))).toBe(true);
    expect(page.querySelector('progress')?.closest("[hidden]")).not.toBeNull();
    expect(page.querySelector('progress')?.getAttribute('max')).toBe('28');
    expect(page.querySelector('progress')?.getAttribute('value')).toBe('0');
    expect(page.querySelector('[aria-label="Check A"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Check ?"]')).not.toBeNull();

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);
    render(<Dex pageMode={DexModes.UNOWN} />, { container, hydrate: true });

    const restoredCards = Array.from(container.querySelectorAll("[aria-pressed]"));
    expect(restoredCards).toHaveLength(28);
    expect(restoredCards.every((card) => !card.closest("[hidden]"))).toBe(true);
    expect(restoredCards.at(-1)).toHaveAccessibleName("Uncheck A");
    expect(restoredCards.at(-1)).toHaveAttribute("aria-pressed", "true");
    const progress = screen.getByRole("progressbar", { name: "Collection progress" });
    expect(progress).toBeVisible();
    expect(progress).toHaveAttribute("value", "1");
  } finally {
    localStorage.removeItem("unown");
    localStorage.removeItem("sortOrder-unown");
  }
});

test("Only ShadowDex cards apply the shadow aura to the regular sprites", () => {
  const { rerender } = render(<Dex pageMode={DexModes.SHADOW} />);
  const shadowCard = screen.getByRole("button", { name: /^(Uncheck|Check) Bulbasaur$/ });
  expect(shadowCard).toHaveClass(styles.shadowCard);
  expect(shadowCard.querySelector(`.${styles.sprite}`)).toHaveAttribute("src", "/images/sprites/1.png");

  rerender(<Dex pageMode={DexModes.DEX} />);
  const regularCard = screen.getByRole("button", { name: /^(Uncheck|Check) Bulbasaur$/ });
  expect(regularCard).not.toHaveClass(styles.shadowCard);
  expect(regularCard.querySelector(`.${styles.sprite}`)).toHaveAttribute("src", "/images/sprites/1.png");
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
