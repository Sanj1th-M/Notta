import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CreateModal from "../../components/CreateModal";

describe("CreateModal keyboard accessibility", () => {
  it("keeps Tab navigation inside the dialog and restores focus to its opener", async () => {
    const user = userEvent.setup();
    const opener = document.createElement("button");
    opener.textContent = "Open create dialog";
    document.body.appendChild(opener);
    opener.focus();

    function Harness() {
      const [open, setOpen] = React.useState(true);
      return open ? (
        <CreateModal
          tree={[]}
          onCreate={vi.fn()}
          onClose={() => setOpen(false)}
        />
      ) : <div>Dialog closed</div>;
    }

    const { unmount } = render(<Harness />);
    const nameInput = screen.getByRole("textbox", { name: "Name" });
    expect(nameInput).toHaveFocus();

    await user.type(nameInput, "New note");
    const createButton = screen.getByRole("button", { name: "Create file" });
    createButton.focus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();

    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(createButton).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.getByText("Dialog closed")).toBeInTheDocument();
    expect(opener).toHaveFocus();

    unmount();
    opener.remove();
  });
});
