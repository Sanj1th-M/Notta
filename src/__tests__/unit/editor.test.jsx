import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({
  editor: {
    document: [],
    tryParseMarkdownToBlocks: vi.fn(),
    replaceBlocks: vi.fn(),
    blocksToMarkdownLossy: vi.fn(),
  },
}));

vi.mock("@blocknote/react", () => ({
  useCreateBlockNote: () => mocks.editor,
}));

vi.mock("@blocknote/mantine", () => ({
  BlockNoteView: ({ onChange }) => (
    <button type="button" onClick={onChange}>Edit document</button>
  ),
}));

vi.mock("../../components/editor/CustomSideMenu", () => ({ CustomSideMenu: () => null }));
vi.mock("../../components/GooeyLoader", () => ({ default: () => <div>Loading editor</div> }));
vi.mock("../../components/Icon", () => ({ default: () => null }));

import Editor from "../../components/Editor";

const markdownBlocks = [{ id: "legacy-block", type: "paragraph", content: [{ type: "text", text: "Legacy note" }] }];
const formattedBlocks = [{
  id: "formatted-block",
  type: "paragraph",
  props: { textColor: "red", backgroundColor: "yellow" },
  content: [{ type: "text", text: "Colored text" }],
}];

function makeNode(overrides = {}) {
  return { id: "note-1", name: "Draft", content: "Legacy markdown", ...overrides };
}

describe("Editor — real component behavior", () => {
  beforeEach(() => {
    cleanup();
    mocks.editor.document = [...markdownBlocks];
    mocks.editor.tryParseMarkdownToBlocks.mockReset().mockResolvedValue(markdownBlocks);
    mocks.editor.replaceBlocks.mockReset().mockImplementation((_current, blocks) => {
      mocks.editor.document = blocks;
    });
    mocks.editor.blocksToMarkdownLossy.mockReset().mockResolvedValue("# Exported Markdown");
  });

  it("loads existing Markdown notes", async () => {
    render(<Editor node={makeNode()} onSave={vi.fn()} onToggleSidebar={vi.fn()} theme="light" />);

    await waitFor(() => expect(mocks.editor.replaceBlocks).toHaveBeenCalled());
    expect(mocks.editor.tryParseMarkdownToBlocks).toHaveBeenCalledWith("Legacy markdown");
    expect(screen.getByRole("button", { name: "Saved" })).toBeInTheDocument();
  });

  it("saves the real editor document in the canonical BlockNote format", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(true);
    mocks.editor.tryParseMarkdownToBlocks.mockResolvedValue(formattedBlocks);
    render(<Editor node={makeNode()} onSave={onSave} onToggleSidebar={vi.fn()} theme="light" />);

    await screen.findByRole("button", { name: "Edit document" });
    await user.click(screen.getByRole("button", { name: "Edit document" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const [, , storedContent] = onSave.mock.calls[0];
    expect(storedContent.startsWith("nottaa:blocknote:v1:")).toBe(true);
    const payload = JSON.parse(storedContent.slice("nottaa:blocknote:v1:".length));
    expect(payload.document).toEqual(formattedBlocks);
    expect(payload.markdown).toBe("# Exported Markdown");
  });

  it("allows retry after a failed save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    render(<Editor node={makeNode()} onSave={onSave} onToggleSidebar={vi.fn()} theme="light" />);

    await screen.findByRole("button", { name: "Edit document" });
    await user.click(screen.getByRole("button", { name: "Edit document" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/save failed/i);
    expect(alert.closest(".editor-footer")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("enforces maxLength={200} on the note title input", () => {
    render(<Editor node={makeNode()} onSave={vi.fn()} onToggleSidebar={vi.fn()} theme="light" />);
    expect(screen.getByPlaceholderText("Untitled note")).toHaveAttribute("maxLength", "200");
  });

  it("syncs same-ID sidebar renames without reloading the document body", async () => {
    const props = { onSave: vi.fn(), onToggleSidebar: vi.fn(), theme: "light" };
    const { rerender } = render(<Editor {...props} node={makeNode()} />);
    await screen.findByRole("button", { name: "Edit document" });

    rerender(<Editor {...props} node={makeNode({ name: "Renamed note" })} />);

    await waitFor(() => expect(screen.getByPlaceholderText("Untitled note")).toHaveValue("Renamed note"));
    expect(mocks.editor.replaceBlocks).toHaveBeenCalledTimes(1);
  });

  it("round-trips text and background colours through save and reopen", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(true);
    mocks.editor.tryParseMarkdownToBlocks.mockResolvedValue(formattedBlocks);
    const { unmount } = render(
      <Editor node={makeNode()} onSave={onSave} onToggleSidebar={vi.fn()} theme="light" />
    );

    await screen.findByRole("button", { name: "Edit document" });
    await user.click(screen.getByRole("button", { name: "Edit document" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));

    const storedContent = onSave.mock.calls[0][2];
    unmount();
    mocks.editor.document = [];
    mocks.editor.replaceBlocks.mockClear();
    render(
      <Editor node={makeNode({ content: storedContent })} onSave={vi.fn()} onToggleSidebar={vi.fn()} theme="light" />
    );

    await waitFor(() => expect(mocks.editor.replaceBlocks).toHaveBeenCalled());
    expect(mocks.editor.replaceBlocks.mock.calls[0][1]).toEqual(formattedBlocks);
    expect(mocks.editor.tryParseMarkdownToBlocks).toHaveBeenCalledTimes(1);
  });
});
