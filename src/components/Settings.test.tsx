import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import Settings from "./Settings";
import DexModes from "../services/DexModes";

const defaultProps = {
  visible: true,
  onVisibleChange: () => {},
  sortOrder: "1",
  onSortOrderChange: () => {},
  includeFormsInCheckedSort: false,
  onIncludeFormsInCheckedSortChange: () => {},
};

beforeAll(() => {
  // JSDOM does not implement the dialog's top-layer methods yet.
  if (!HTMLDialogElement.prototype.showModal) {
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
        },
      },
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = false;
        },
      },
    });
  }
});

afterEach(() => localStorage.clear());

test("Number option should show in Dex mode", () => {
  render(<Settings {...defaultProps} pageMode={DexModes.DEX} />);
  expect(screen.getByRole("option", { name: "Pokédex Number" })).toBeTruthy();
});

test("Number option should NOT show in Unown mode", () => {
  render(<Settings {...defaultProps} pageMode={DexModes.UNOWN} />);
  expect(screen.queryByRole("option", { name: "Pokédex Number" })).toBeNull();
});

test("Opening the dialog moves focus inside and Escape restores it", () => {
  function ControlledSettings() {
    const [visible, setVisible] = useState(false);
    return (
      <>
        <button onClick={() => setVisible(true)}>Open settings</button>
        <Settings
          {...defaultProps}
          visible={visible}
          onVisibleChange={setVisible}
          pageMode={DexModes.DEX}
        />
      </>
    );
  }

  render(<ControlledSettings />);
  const trigger = screen.getByRole("button", { name: "Open settings" });
  expect(screen.queryByRole("dialog")).toBeNull();

  trigger.focus();
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "Settings" });
  expect(dialog).toHaveAttribute("aria-modal", "true");
  expect(screen.getByRole("button", { name: "Close settings" })).toHaveFocus();

  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();

  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: /^Data management/ }));
  fireEvent(screen.getByRole("dialog", { name: "Data management" }), new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();

  fireEvent.click(trigger);
  expect(screen.getByRole("dialog", { name: "Settings" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Close settings" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();
});

test("Import feedback is announced and associated with the invalid field", () => {
  render(<Settings {...defaultProps} pageMode={DexModes.DEX} />);
  fireEvent.click(screen.getByRole("button", { name: /^Data management/ }));
  const input = screen.getByRole("textbox", { name: "Import data" });

  fireEvent.click(screen.getByRole("button", { name: "Import data" }));
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription(/Please enter data to import/);
  expect(input).toHaveFocus();

  fireEvent.change(input, { target: { value: '{"dex":[1,4]}' } });
  fireEvent.click(screen.getByRole("button", { name: "Import data" }));
  expect(input).not.toHaveAttribute("aria-invalid");
  expect(screen.getByText(/Data imported successfully/)).toHaveAttribute("role", "status");
  expect(localStorage.getItem("dex")).toBe("[1,4]");
});

test("Export provides a selectable backup when clipboard copying is unavailable", async () => {
  localStorage.setItem("dex", "[1,4]");
  render(<Settings {...defaultProps} pageMode={DexModes.DEX} />);

  fireEvent.click(screen.getByRole("button", { name: /^Data management/ }));
  fireEvent.click(screen.getByRole("button", { name: "Export data" }));
  const backup = await screen.findByRole("textbox", { name: "Exported backup" });
  expect(backup).toHaveValue('{"dex":[1,4]}');
  expect(backup).toHaveAttribute("readonly");
});

test("Data management opens as a submenu and its back button restores focus", () => {
  render(<Settings {...defaultProps} pageMode={DexModes.DEX} />);
  expect(screen.queryByRole("button", { name: "Export data" })).toBeNull();
  expect(screen.getByRole("combobox", { name: "Sort order" })).toHaveAccessibleDescription(
    "Choose the order of your Pokémon.",
  );
  expect(screen.getByRole("button", { name: /^Data management/ })).toHaveAccessibleName(
    "Data management Back up or restore your collection.",
  );

  fireEvent.click(screen.getByRole("button", { name: /^Data management/ }));
  expect(screen.getByRole("dialog", { name: "Data management" })).toHaveAccessibleDescription(
    "Export a backup of your collection or transfer it to another device.",
  );
  const back = screen.getByRole("button", { name: "Back to settings" });
  expect(back).toHaveFocus();
  expect(screen.getByRole("button", { name: "Export data" })).toBeVisible();
  expect(screen.queryByRole("combobox", { name: "Sort order" })).toBeNull();

  fireEvent.click(back);
  expect(screen.getByRole("dialog", { name: "Settings" })).toBeVisible();
  expect(screen.getByRole("button", { name: /^Data management/ })).toHaveFocus();
});
