import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({
  sideMenuState: { blockId: "block-1" },
  useRealMenuWrapper: false,
  editor: {
    dictionary: {
      drag_handle: {
        delete_menuitem: "Delete",
        colors_menuitem: "Colors",
        header_row_menuitem: "Header row",
        header_column_menuitem: "Header column",
      },
    },
    schema: {
      blockSchema: {
        paragraph: { propSchema: { textColor: { default: "default" }, backgroundColor: { default: "default" } } },
        heading: { propSchema: { textColor: { default: "default" }, backgroundColor: { default: "default" }, level: { default: 1 }, isToggleable: { default: false } } },
        codeBlock: { propSchema: { language: { default: "text" } } },
      },
    },
    getBlock: vi.fn(),
    getSelection: vi.fn(),
    updateBlock: vi.fn(),
    removeBlocks: vi.fn(),
    focus: vi.fn(),
  },
}));

vi.mock("@blocknote/core/extensions", () => ({
  SideMenuExtension: { key: "sideMenu" },
}));

vi.mock("@blocknote/react", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    SideMenuController: ({ sideMenu }) => sideMenu({}),
    SideMenu: ({ children }) => <div>{children}</div>,
    DragHandleButton: ({ dragHandleMenu }) => dragHandleMenu(),
    DragHandleMenu: ({ children }) =>
      mocks.useRealMenuWrapper ? (
        <actual.DragHandleMenu>{children}</actual.DragHandleMenu>
      ) : (
        <div data-testid="drag-menu">{children}</div>
      ),
    useBlockNoteEditor: () => mocks.editor,
    useExtensionState: (_ext, { selector }) => selector(mocks.sideMenuState),
  };
});

import { BlockNoteContext, ComponentsContext } from "@blocknote/react";
import { MantineProvider, Menu as MantineMenu } from "@mantine/core";
import { CustomSideMenu } from "../../components/editor/CustomSideMenu";

describe("CustomSideMenu — BlockNote 0.59.0 blockId integration", () => {
  beforeEach(() => {
    mocks.useRealMenuWrapper = false;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    mocks.sideMenuState = { blockId: "block-1" };
    mocks.editor.getBlock.mockReset().mockReturnValue({
      id: "block-1",
      type: "paragraph",
      props: { textColor: "default", backgroundColor: "default" },
    });
    mocks.editor.getSelection.mockReset().mockReturnValue(null);
    mocks.editor.updateBlock.mockReset();
    mocks.editor.removeBlocks.mockReset();
    mocks.editor.focus.mockReset();
  });

  it("updates block type for Turn into options including Toggle Headings", async () => {
    const user = userEvent.setup();
    render(<CustomSideMenu />);

    await user.click(screen.getByRole("button", { name: "Turn into" }));
    const turnMenu = screen.getByRole("menu");
    expect(within(turnMenu).getAllByRole("menuitem")).toHaveLength(15);

    await user.click(within(turnMenu).getByRole("menuitem", { name: "Toggle Heading 2" }));
    expect(mocks.editor.updateBlock).toHaveBeenCalledWith("block-1", {
      type: "heading",
      props: { level: 2, isToggleable: true },
    });
    expect(mocks.editor.focus).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Turn into" }));
    await user.click(screen.getByRole("menuitem", { name: "Code" }));
    expect(mocks.editor.updateBlock).toHaveBeenCalledWith("block-1", {
      type: "codeBlock",
    });
  });

  it("applies textColor and backgroundColor from the Colour submenu", async () => {
    const user = userEvent.setup();
    render(<CustomSideMenu />);

    await user.click(screen.getByRole("button", { name: "Colour" }));
    const redItems = screen.getAllByRole("menuitem", { name: /red/i });
    await user.click(redItems[0]);
    expect(mocks.editor.updateBlock).toHaveBeenCalledWith("block-1", {
      props: { textColor: "red" },
    });

    await user.click(screen.getByRole("button", { name: "Colour" }));
    const blueItems = screen.getAllByRole("menuitem", { name: /blue/i });
    await user.click(blueItems[1]);
    expect(mocks.editor.updateBlock).toHaveBeenCalledWith("block-1", {
      props: { backgroundColor: "blue" },
    });
  });

  it("hides Colour menu when block type does not support color props (codeBlock)", () => {
    mocks.editor.getBlock.mockReturnValue({
      id: "block-1",
      type: "codeBlock",
      props: { language: "javascript" },
    });

    render(<CustomSideMenu />);
    expect(screen.queryByRole("button", { name: "Colour" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn into" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("deletes the active block or the multi-block selection", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<CustomSideMenu />);

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(mocks.editor.removeBlocks).toHaveBeenCalledWith(["block-1"]);

    mocks.editor.removeBlocks.mockReset();
    mocks.editor.getSelection.mockReturnValue({
      blocks: [{ id: "block-1" }, { id: "block-2" }],
    });
    rerender(<CustomSideMenu />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(mocks.editor.removeBlocks).toHaveBeenCalledWith(["block-1", "block-2"]);
  });

  it("renders a scrollable bottom sheet on mobile and supports Turn into, Back, and Delete", async () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const user = userEvent.setup();
    render(<CustomSideMenu />);

    const dialog = screen.getByRole("dialog", { name: "Block options" });
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Turn into" }));
    const turnMenu = screen.getByRole("menu");
    expect(within(turnMenu).getAllByRole("menuitem")).toHaveLength(15);

    await user.click(within(turnMenu).getByRole("menuitem", { name: "Toggle Heading 4" }));
    expect(mocks.editor.updateBlock).toHaveBeenCalledWith("block-1", {
      type: "heading",
      props: { level: 4, isToggleable: true },
    });
    expect(mocks.editor.focus).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Turn into" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(mocks.editor.removeBlocks).toHaveBeenCalledWith(["block-1"]);
  });

  it("keeps keyboard focus inside the mobile sheet with the real BlockNote menu wrapper", async () => {
    mocks.useRealMenuWrapper = true;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const user = userEvent.setup();
    const components = {
      Generic: {
        Menu: {
          Dropdown: ({ children, ...props }) => (
            <MantineMenu.Dropdown {...props}>{children}</MantineMenu.Dropdown>
          ),
        },
      },
    };

    render(
      <MantineProvider>
        <BlockNoteContext.Provider value={{ editor: mocks.editor }}>
          <ComponentsContext.Provider value={components}>
            <MantineMenu opened>
              <MantineMenu.Target>
                <button type="button">Menu trigger</button>
              </MantineMenu.Target>
              <CustomSideMenu />
            </MantineMenu>
          </ComponentsContext.Provider>
        </BlockNoteContext.Provider>
      </MantineProvider>
    );

    const dialog = screen.getByRole("dialog", { name: "Block options" });
    expect(document.querySelector(".bn-drag-handle-menu")).toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Turn into" })).toHaveFocus());

    await user.click(within(dialog).getByRole("button", { name: "Turn into" }));
    const turnMenu = within(dialog).getByRole("menu");
    const turnItems = within(turnMenu).getAllByRole("menuitem");
    await waitFor(() => expect(turnItems[0]).toHaveFocus());

    const sheetButtons = Array.from(dialog.querySelectorAll("button:not([disabled])"));
    const firstSheetButton = sheetButtons[0];
    const lastSheetButton = sheetButtons[sheetButtons.length - 1];
    const documentKeydown = vi.fn();
    document.addEventListener("keydown", documentKeydown);

    lastSheetButton.focus();
    expect(lastSheetButton).toHaveFocus();
    const tabWasPrevented = fireEvent.keyDown(dialog, {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    expect(tabWasPrevented).toBe(false);
    expect(firstSheetButton).toHaveFocus();
    expect(documentKeydown).not.toHaveBeenCalled();

    firstSheetButton.focus();
    const reverseTabWasPrevented = fireEvent.keyDown(dialog, {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    expect(reverseTabWasPrevented).toBe(false);
    expect(lastSheetButton).toHaveFocus();
    expect(documentKeydown).not.toHaveBeenCalled();
    document.removeEventListener("keydown", documentKeydown);

    await user.click(within(dialog).getByRole("button", { name: "Back" }));
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Turn into" })).toHaveFocus());

    await user.click(within(dialog).getByRole("button", { name: "Colour" }));
    const colorMenu = within(dialog).getByRole("menu");
    await waitFor(() => expect(within(colorMenu).getAllByRole("menuitem")[0]).toHaveFocus());

    await user.click(within(dialog).getByRole("button", { name: "Back" }));
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Turn into" })).toHaveFocus());
  });

});
