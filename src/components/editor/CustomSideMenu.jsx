import { useLayoutEffect, useRef, useState } from "react";
import {
  SideMenuController,
  SideMenu,
  DragHandleButton,
  DragHandleMenu,
  useBlockNoteEditor,
  useExtensionState,
} from "@blocknote/react";
import { SideMenuExtension } from "@blocknote/core/extensions";
import {
  FiCheck,
  FiChevronRight,
  FiDroplet,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import { MdCheckBox, MdFormatListBulleted, MdFormatListNumbered, MdTitle } from "react-icons/md";
import { BiText } from "react-icons/bi";
import { BsChatSquareQuote, BsCodeSlash } from "react-icons/bs";

const blockTypes = [
  { title: "Text", type: "paragraph", icon: BiText },
  { title: "Heading 1", type: "heading", props: { level: 1, isToggleable: false }, icon: MdTitle },
  { title: "Heading 2", type: "heading", props: { level: 2, isToggleable: false }, icon: MdTitle },
  { title: "Heading 3", type: "heading", props: { level: 3, isToggleable: false }, icon: MdTitle },
  { title: "Heading 4", type: "heading", props: { level: 4, isToggleable: false }, icon: MdTitle },
  { title: "Bulleted List", type: "bulletListItem", icon: MdFormatListBulleted },
  { title: "Numbered List", type: "numberedListItem", icon: MdFormatListNumbered },
  { title: "To-do List", type: "checkListItem", icon: MdCheckBox },
  { title: "Toggle List", type: "toggleListItem", icon: MdFormatListBulleted },
  { title: "Code", type: "codeBlock", icon: BsCodeSlash },
  { title: "Quote", type: "quote", icon: BsChatSquareQuote },
  { title: "Toggle Heading 1", type: "heading", props: { level: 1, isToggleable: true }, icon: MdTitle },
  { title: "Toggle Heading 2", type: "heading", props: { level: 2, isToggleable: true }, icon: MdTitle },
  { title: "Toggle Heading 3", type: "heading", props: { level: 3, isToggleable: true }, icon: MdTitle },
  { title: "Toggle Heading 4", type: "heading", props: { level: 4, isToggleable: true }, icon: MdTitle },
];

const colorOptions = [
  { label: "Auto", value: "default", swatch: "transparent" },
  { label: "Gray", value: "gray", swatch: "#9ca3af" },
  { label: "Brown", value: "brown", swatch: "#92400e" },
  { label: "Red", value: "red", swatch: "#dc2626" },
  { label: "Orange", value: "orange", swatch: "#ea580c" },
  { label: "Yellow", value: "yellow", swatch: "#ca8a04" },
  { label: "Green", value: "green", swatch: "#16a34a" },
  { label: "Blue", value: "blue", swatch: "#0284c7" },
  { label: "Purple", value: "purple", swatch: "#7c3aed" },
  { label: "Pink", value: "pink", swatch: "#db2777" },
];

const dragMenuVersion = "menu-v4";
const turnIntoPanelId = "custom-drag-menu-turn-into";
const colorPanelId = "custom-drag-menu-colours";
const viewportMargin = 12;

function CustomDragHandleMenu() {
  const editor = useBlockNoteEditor();
  const block = useExtensionState(SideMenuExtension, {
    editor,
    selector: (state) => state?.block,
  });
  const [showTurnInto, setShowTurnInto] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [submenuOffset, setSubmenuOffset] = useState(0);
  const menuRef = useRef(null);
  const turnIntoPanelRef = useRef(null);
  const colorPanelRef = useRef(null);

  useLayoutEffect(() => {
    const updatePosition = () => {
      const panel = showTurnInto ? turnIntoPanelRef.current : colorPanelRef.current;
      const menu = menuRef.current;

      if (!panel || !menu) return;
      if (window.matchMedia("(max-width: 768px)").matches) {
        setSubmenuOffset(0);
        return;
      }

      const preferredOffset = showColors ? 48 : 0;
      const menuRect = menu.getBoundingClientRect();
      const maxAvailableHeight = window.innerHeight - viewportMargin * 2;
      const panelHeight = Math.min(panel.scrollHeight, maxAvailableHeight);
      const preferredTop = menuRect.top + preferredOffset;
      const lowestTop = window.innerHeight - panelHeight - viewportMargin;
      const nextTop = Math.min(Math.max(preferredTop, viewportMargin), lowestTop);

      setSubmenuOffset(Math.round(nextTop - menuRect.top));
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    return () => window.removeEventListener("resize", updatePosition);
  }, [showTurnInto, showColors]);

  const updateBlockType = (blockType) => {
    if (!block) return;
    editor.updateBlock(block, {
      type: blockType.type,
      ...(blockType.props ? { props: blockType.props } : {}),
    });
    editor.focus();
  };

  const isActiveBlockType = (blockType) => {
    if (!block || block.type !== blockType.type) return false;

    if (blockType.type === "heading") {
      return (
        block.props?.level === blockType.props?.level &&
        Boolean(block.props?.isToggleable) === Boolean(blockType.props?.isToggleable)
      );
    }

    return true;
  };

  const updateBlockColor = (propName, value) => {
    if (!block) return;
    editor.updateBlock(block, {
      props: {
        [propName]: value,
      },
    });
    editor.focus();
  };

  const removeBlock = () => {
    if (!block) return;
    const selectedBlocks = editor.getSelection()?.blocks;
    const blocksToRemove = selectedBlocks?.some((selectedBlock) => selectedBlock.id === block.id)
      ? selectedBlocks
      : [block];

    editor.removeBlocks(blocksToRemove);
  };

  return (
    <div className="custom-drag-menu" data-menu-version={dragMenuVersion} ref={menuRef}>
      <button
        className="custom-drag-menu-item"
        type="button"
        aria-expanded={showTurnInto}
        aria-controls={turnIntoPanelId}
        onClick={() => {
          setShowTurnInto((open) => !open);
          setShowColors(false);
        }}
      >
        <span className="custom-drag-menu-label">
          <FiRefreshCw className="custom-drag-menu-icon" />
          Turn into
        </span>
        <FiChevronRight className={showTurnInto ? "custom-drag-menu-chevron open" : "custom-drag-menu-chevron"} />
      </button>

      {showTurnInto && (
        <div
          className="custom-submenu-panel custom-turn-panel"
          id={turnIntoPanelId}
          role="menu"
          ref={turnIntoPanelRef}
          style={{ "--submenu-offset-y": `${submenuOffset}px` }}
        >
          {blockTypes.map((blockType) => {
            const Icon = blockType.icon;
            return (
              <button
                className="custom-turn-item"
                type="button"
                role="menuitem"
                key={blockType.type + (blockType.props?.level || "")}
                onClick={() => updateBlockType(blockType)}
              >
                <Icon className="custom-turn-icon" />
                <span>{blockType.title}</span>
                {isActiveBlockType(blockType) && <FiCheck className="custom-color-check" />}
              </button>
            );
          })}
        </div>
      )}

      <button
        className="custom-drag-menu-item"
        type="button"
        aria-expanded={showColors}
        aria-controls={colorPanelId}
        onClick={() => {
          setShowColors((open) => !open);
          setShowTurnInto(false);
        }}
      >
        <span className="custom-drag-menu-label">
          <FiDroplet className="custom-drag-menu-icon" />
          Colour
        </span>
        <FiChevronRight className={showColors ? "custom-drag-menu-chevron open" : "custom-drag-menu-chevron"} />
      </button>

      {showColors && (
        <div
          className="custom-submenu-panel custom-color-panel"
          id={colorPanelId}
          role="menu"
          ref={colorPanelRef}
          style={{ "--submenu-offset-y": `${submenuOffset}px` }}
        >
          <div className="custom-color-column">
            <div className="custom-color-label">Text</div>
            {colorOptions.map((color) => {
              const isDefault = color.value === "default";
              return (
                <button
                  className="custom-color-item"
                  type="button"
                  role="menuitem"
                  key={`text-${color.value}`}
                  onClick={() => updateBlockColor("textColor", color.value)}
                >
                  <span
                    className="custom-color-swatch"
                    style={{
                      color: isDefault ? "var(--text-primary)" : color.swatch,
                      border: "none",
                      backgroundColor: "transparent",
                      fontWeight: 700,
                    }}
                  >
                    A
                  </span>
                  <span>{color.label}</span>
                  {block?.props?.textColor === color.value && <FiCheck className="custom-color-check" />}
                </button>
              );
            })}
          </div>

          <div className="custom-color-column">
            <div className="custom-color-label">Background</div>
            {colorOptions.map((color) => {
              const isDefault = color.value === "default";
              return (
                <button
                  className="custom-color-item"
                  type="button"
                  role="menuitem"
                  key={`background-${color.value}`}
                  onClick={() => updateBlockColor("backgroundColor", color.value)}
                >
                  <span
                    className="custom-color-swatch"
                    style={{
                      backgroundColor: "transparent",
                      color: isDefault ? "var(--text-primary)" : color.swatch,
                      border: "none",
                      fontWeight: 700,
                    }}
                  >
                    A
                  </span>
                  <span>{color.label}</span>
                  {block?.props?.backgroundColor === color.value && <FiCheck className="custom-color-check" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button className="custom-drag-menu-item" type="button" onClick={removeBlock}>
        <span className="custom-drag-menu-label">
          <FiTrash2 className="custom-drag-menu-icon" />
          Delete
        </span>
      </button>
    </div>
  );
}

function CustomDragHandleDropdown() {
  return (
    <DragHandleMenu>
      <CustomDragHandleMenu />
    </DragHandleMenu>
  );
}

export function CustomSideMenu(props) {
  return (
    <SideMenuController
      {...props}
      sideMenu={(sideMenuProps) => (
        <SideMenu {...sideMenuProps}>
          {/* Use the default DragHandleButton which already has the 6-dot icon */}
          <DragHandleButton {...sideMenuProps} dragHandleMenu={CustomDragHandleDropdown} />
        </SideMenu>
      )}
    />
  );
}
