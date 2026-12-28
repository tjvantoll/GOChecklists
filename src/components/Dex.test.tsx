import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { AnchorHTMLAttributes } from "react";

import Dex from "./Dex";
import styles from "./Dex.module.css";

import DexModes from "../services/DexModes";
import SortModes from "../services/SortModes";
import { createShareImage } from "../services/share";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({
    to,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
    <a href={to} {...props} />
  ),
}));

vi.mock("../services/share", async (importOriginal) => ({
  ...await importOriginal<typeof import("../services/share")>(),
  createShareImage: vi.fn(),
}));

beforeAll(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
      close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
    });
  }
});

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
    expect(page.querySelector('[aria-label="Share"]')?.hasAttribute("disabled")).toBe(true);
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

test("Sharing uses the current unchecked items and offers text and PNG exports", async () => {
  const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
  const share = vi.fn().mockResolvedValue(undefined);
  const canShare = vi.fn().mockReturnValue(true);
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const originalShare = Object.getOwnPropertyDescriptor(navigator, "share");
  const originalCanShare = Object.getOwnPropertyDescriptor(navigator, "canShare");
  const createUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:checklist");
  const revokeUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  Object.defineProperties(navigator, {
    clipboard: { configurable: true, value: clipboard },
    share: { configurable: true, value: share },
    canShare: { configurable: true, value: canShare },
  });
  const file = new File(["image"], "gochecklists-unown-missing.png", { type: "image/png" });
  vi.mocked(createShareImage).mockResolvedValue(file);
  localStorage.setItem("unown", JSON.stringify(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ!?").filter((name) => name !== "B" && name !== "Z")));

  try {
    render(<Dex pageMode={DexModes.UNOWN} />);
    fireEvent.click(screen.getByRole("button", { name: "Check B" }));
    fireEvent.click(screen.getByRole("button", { name: "Uncheck A" }));
    const trigger = screen.getByRole("button", { name: "Share" });
    expect(trigger).toBeEnabled();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Share UnownDex" });
    const text = "UnownDex — 2 missing\n\nA, Z";
    expect(within(dialog).getByRole("textbox", { name: "Text to share" })).toHaveValue(text);
    fireEvent.click(within(dialog).getByRole("button", { name: "Copy text" }));
    expect(clipboard.writeText).toHaveBeenCalledWith(text);
    expect(await within(dialog).findByText("Copied to clipboard.")).toBeVisible();
    fireEvent.click(within(dialog).getByRole("button", { name: "Share text" }));
    expect(share).toHaveBeenCalledWith({ title: "UnownDex — 2 missing", text });

    fireEvent.click(within(dialog).getByRole("button", { name: "Image" }));
    const download = await within(dialog).findByRole("link", { name: "Download PNG" });
    expect(createShareImage).toHaveBeenCalledWith(DexModes.UNOWN, [
      { name: "A", owned: false }, { name: "Z", owned: false },
    ], expect.any(AbortSignal));
    expect(download).toHaveAttribute("href", "blob:checklist");
    expect(download).toHaveAttribute("download", file.name);
    fireEvent.click(within(dialog).getByRole("button", { name: "Share image" }));
    expect(share).toHaveBeenCalledWith({ files: [file] });
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog", { name: "Share UnownDex" })).toBeNull();
    expect(trigger).toHaveFocus();
    expect(revokeUrl).toHaveBeenCalledWith("blob:checklist");
  } finally {
    localStorage.removeItem("unown");
    for (const [key, descriptor] of [
      ["clipboard", originalClipboard], ["share", originalShare], ["canShare", originalCanShare],
    ] as const) {
      if (descriptor) Object.defineProperty(navigator, key, descriptor);
      else Reflect.deleteProperty(navigator, key);
    }
    createUrl.mockRestore();
    revokeUrl.mockRestore();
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
