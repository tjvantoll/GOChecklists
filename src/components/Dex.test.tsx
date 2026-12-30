import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { AnchorHTMLAttributes } from "react";

import Dex from "./Dex";
import styles from "./Dex.module.css";

import DexModes from "../services/DexModes";
import SortModes from "../services/SortModes";
import PokemonService from "../services/pokemon";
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
    const cards = page.querySelectorAll('button[aria-pressed="false"]');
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
      { name: "A", imagePath: "/images/sprites/201-a.png" }, { name: "Z", imagePath: "/images/sprites/201-z.png" },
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

test("Share optionally includes missing forms with their names and images", async () => {
  const service = new PokemonService();
  const mode = DexModes.SHINY;
  const owned = service.getMons(mode, []).flatMap((mon): (string | number)[] => {
    if (!("id" in mon) || [1, 19, 150].includes(mon.id)) return [];
    const forms = service.getForms(mon.id, mode).filter((form) =>
      !(mon.id === 37 && form.id === "alola") && !(mon.id === 479 && form.id === "wash"),
    );
    return [mon.id, ...forms.map((form) => `${mon.id}:${form.id}`)];
  });
  localStorage.setItem("shinies", JSON.stringify(owned));
  const createUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:forms");
  const revokeUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  vi.mocked(createShareImage).mockResolvedValue(new File(["image"], "missing.png", { type: "image/png" }));
  try {
    render(<Dex pageMode={mode} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const dialog = screen.getByRole("dialog", { name: "Share ShinyDex" });
    const checkbox = within(dialog).getByRole("checkbox", { name: "Include forms" });
    const text = () => within(dialog).getByRole("textbox", { name: "Text to share" });
    expect(checkbox).not.toBeChecked();
    expect(text()).toHaveValue("ShinyDex — 3 missing\n\nBulbasaur, Rattata, Mewtwo");

    fireEvent.click(checkbox);
    expect(text()).toHaveValue("ShinyDex — 6 missing\n\nBulbasaur, Rattata (Kanto), Rattata (Alola), Vulpix (Alola), Mewtwo, Rotom (Wash)");
    expect(within(dialog).getByText("6 missing items")).toBeVisible();
    fireEvent.click(within(dialog).getByRole("button", { name: "Image" }));
    await within(dialog).findByRole("link", { name: "Download PNG" });
    expect(createShareImage).toHaveBeenLastCalledWith(mode, [
      { name: "Bulbasaur", imagePath: "/images/shiny-sprites/1.png" },
      { name: "Rattata", formName: "Kanto", imagePath: "/images/shiny-sprites/19.png" },
      { name: "Rattata", formName: "Alola", imagePath: "/images/shiny-sprites/19-alola.png" },
      { name: "Vulpix", formName: "Alola", imagePath: "/images/shiny-sprites/37-alola.png" },
      { name: "Mewtwo", imagePath: "/images/shiny-sprites/150.png" },
      { name: "Rotom", formName: "Wash", imagePath: "/images/shiny-sprites/479-wash.png" },
    ], expect.any(AbortSignal));

    fireEvent.click(checkbox);
    await within(dialog).findByRole("link", { name: "Download PNG" });
    expect(createShareImage).toHaveBeenLastCalledWith(mode, [
      { name: "Bulbasaur", imagePath: "/images/shiny-sprites/1.png" },
      { name: "Rattata", imagePath: "/images/shiny-sprites/19.png" },
      { name: "Mewtwo", imagePath: "/images/shiny-sprites/150.png" },
    ], expect.any(AbortSignal));
    fireEvent.click(within(dialog).getByRole("button", { name: "Close sharing" }));
    expect(JSON.parse(localStorage.getItem("shinies")!)).toEqual(owned);
  } finally {
    localStorage.removeItem("shinies");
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
    "/dex", "/shiny", "/lucky", "/shadow",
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

test("Form tracking preserves the species total and supports canceling or clearing recorded forms", () => {
  localStorage.setItem("dex", JSON.stringify([37]));
  try {
    const { unmount } = render(<Dex pageMode={DexModes.DEX} />);
    const progress = screen.getByRole("progressbar", { name: "Collection progress" });
    const formsButton = screen.getByRole("button", { name: "Vulpix forms, 0 of 2 collected" });
    expect(progress).toHaveAttribute("value", "1");
    fireEvent.click(formsButton);
    const dialog = screen.getByRole("dialog", { name: "Vulpix forms" });
    const alola = within(dialog).getByRole("button", { name: "Alola" });
    expect(alola).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(alola);
    expect(alola).toHaveAttribute("aria-pressed", "true");
    expect(progress).toHaveAttribute("value", "1");
    expect(JSON.parse(localStorage.getItem("dex")!)).toEqual([37, "37:alola"]);
    fireEvent.click(within(dialog).getByRole("button", { name: "Close forms" }));
    expect(formsButton).toHaveFocus();
    expect(formsButton).toHaveAccessibleName("Vulpix forms, 1 of 2 collected");

    fireEvent.click(screen.getByRole("button", { name: "Uncheck Vulpix" }));
    const confirm = screen.getByRole("dialog", { name: "Uncheck Vulpix?" });
    fireEvent.click(within(confirm).getByRole("button", { name: "Cancel" }));
    expect(progress).toHaveAttribute("value", "1");

    fireEvent.click(screen.getByRole("button", { name: "Uncheck Vulpix" }));
    fireEvent.click(screen.getByRole("button", { name: "Uncheck all" }));
    expect(progress).toHaveAttribute("value", "0");
    expect(JSON.parse(localStorage.getItem("dex")!)).toEqual([]);

    // Selecting a form on an unchecked species checks it, removing the last clears it.
    fireEvent.click(formsButton);
    const formDialog = screen.getByRole("dialog", { name: "Vulpix forms" });
    const kanto = within(formDialog).getByRole("button", { name: "Kanto" });
    fireEvent.click(kanto);
    expect(progress).toHaveAttribute("value", "1");
    fireEvent.click(kanto);
    expect(progress).toHaveAttribute("value", "0");
    unmount();
  } finally {
    localStorage.removeItem("dex");
  }
});

test("Forms are filtered by checklist and their selection is independently saved", () => {
  localStorage.setItem("dex", JSON.stringify([52, "52:galar"]));
  localStorage.setItem("shinies", JSON.stringify([52, "52:alola"]));
  try {
    const { rerender } = render(<Dex pageMode={DexModes.SHINY} />);
    fireEvent.click(screen.getByRole("button", { name: "Meowth forms, 1 of 3 collected" }));
    const dialog = screen.getByRole("dialog", { name: "Meowth forms" });
    expect(within(dialog).getByRole("button", { name: "Alola" })).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog).getByRole("button", { name: "Galar" })).toHaveAttribute("aria-pressed", "false");
    expect(within(dialog).getByRole("button", { name: "Galar" }).querySelector("img")).toHaveAttribute("src", "/images/shiny-sprites/52-galar.png");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close forms" }));
    expect(screen.queryByRole("button", { name: /^Mewtwo forms,/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Check Mewtwo" }));
    expect(JSON.parse(localStorage.getItem("shinies")!)).toEqual([52, "52:alola", 150]);
    fireEvent.click(screen.getByRole("button", { name: "Uncheck Mewtwo" }));
    expect(screen.queryByRole("dialog", { name: "Uncheck Mewtwo?" })).toBeNull();
    expect(JSON.parse(localStorage.getItem("shinies")!)).toEqual([52, "52:alola"]);
    rerender(<Dex pageMode={DexModes.SHADOW} />);
    expect(screen.queryByRole("button", { name: /^Meowth forms,/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Check Meowth" }));
    expect(JSON.parse(localStorage.getItem("shadows")!)).toEqual([52, "52:kanto"]);
    expect(JSON.parse(localStorage.getItem("dex")!)).toEqual([52, "52:galar"]);
  } finally {
    localStorage.removeItem("dex");
    localStorage.removeItem("shinies");
    localStorage.removeItem("shadows");
  }
});

test("Closing forms applies Checked sorting immediately and keeps focus at the original card position", () => {
  localStorage.setItem("dex", JSON.stringify([1, 19, "19:kanto", 25]));
  localStorage.setItem("sortOrder-dex", SortModes.CHECKED);
  localStorage.setItem("includeFormsInCheckedSort", "true");
  try {
    const { container } = render(<Dex pageMode={DexModes.DEX} />);
    const species = () => Array.from(container.querySelectorAll<HTMLElement>(`.${styles.speciesToggle}`));
    const rattata = screen.getByRole("button", { name: "Uncheck Rattata" });
    const incompleteIndex = species().indexOf(rattata);

    fireEvent.click(screen.getByRole("button", { name: "Rattata forms, 1 of 2 collected" }));
    let dialog = screen.getByRole("dialog", { name: "Rattata forms" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Alola" }));
    expect(species().indexOf(rattata)).toBe(incompleteIndex);
    fireEvent.click(within(dialog).getByRole("button", { name: "Close forms" }));
    const completeIndex = species().indexOf(rattata);
    expect(completeIndex).toBeGreaterThan(incompleteIndex);
    expect(species()[incompleteIndex]).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Rattata forms, 2 of 2 collected" }));
    dialog = screen.getByRole("dialog", { name: "Rattata forms" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Alola" }));
    expect(species().indexOf(rattata)).toBe(completeIndex);
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(species().indexOf(rattata)).toBe(incompleteIndex);
    expect(species()[completeIndex]).toHaveFocus();
  } finally {
    localStorage.clear();
  }
});

test("The global forms sorting setting updates Checked order and persists across checklists", async () => {
  localStorage.setItem("dex", JSON.stringify([19, "19:kanto"]));
  localStorage.setItem("shinies", JSON.stringify([19, "19:alola"]));
  localStorage.setItem("sortOrder-dex", SortModes.CHECKED);
  localStorage.setItem("sortOrder-shiny", SortModes.CHECKED);
  try {
    const { container, rerender } = render(<Dex pageMode={DexModes.DEX} />);
    const speciesOrder = () => Array.from(container.querySelectorAll("button[aria-pressed]"), (button) => button.getAttribute("aria-label"));
    const before = () => speciesOrder().indexOf("Uncheck Rattata") < speciesOrder().indexOf("Check Pikachu");
    expect(before()).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const setting = screen.getByRole("switch", { name: "Include forms when sorting by Checked" });
    expect(setting).not.toBeChecked();
    fireEvent.click(setting);
    expect(setting).toBeChecked();
    expect(before()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));

    rerender(<Dex pageMode={DexModes.SHINY} />);
    expect(before()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Rattata forms, 1 of 2 collected" }));
    const dialog = screen.getByRole("dialog", { name: "Rattata forms" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Kanto" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Close forms" }));
    await waitFor(() => expect(before()).toBe(false));

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("switch", { name: "Include forms when sorting by Checked" })).toBeChecked();
    fireEvent.click(screen.getByRole("switch", { name: "Include forms when sorting by Checked" }));
    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));
    rerender(<Dex pageMode={DexModes.DEX} />);
    expect(before()).toBe(false);
    expect(screen.getByRole("progressbar", { name: "Collection progress" })).toHaveAttribute("value", "1");
  } finally {
    localStorage.clear();
  }
});
