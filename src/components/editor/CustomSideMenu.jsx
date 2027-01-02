import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  SideMenuController,
  SideMenu,
  DragHandleButton,
  DragHandleMenu,
  useBlockNoteEditor,
  useExtensionState,
} from "@blocknote/react";
import { SideMenuExtension } from "@blocknote/core/extensions";

const svgBase = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

function RefreshIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

function ChevronRightIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function DropletIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M12 2.69 5.66 9.03a7 7 0 1 0 9.9 0Z" />
    </svg>
  );
}

function TrashIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

function CheckIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function TextIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M4 7V5h16v2" />
      <path d="M12 5v14" />
      <path d="M8 19h8" />
    </svg>
  );
}

function HeadingIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M5 6h14" />
      <path d="M12 6v13" />
    </svg>
  );
}

function BulletListIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <circle cx="5" cy="7" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="5" cy="17" r="1.2" fill="currentColor" stroke="none" />
      <path d="M9 7h11" />
      <path d="M9 12h11" />
      <path d="M9 17h11" />
    </svg>
  );
}

function NumberedListIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M4 6h1v4" />
      <path d="M4 10h2" />
      <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
      <path d="M10 6h10" />
      <path d="M10 12h10" />
      <path d="M10 18h10" />
    </svg>
  );
}

function TodoListIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </svg>
  );
}

function ToggleListIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="m5 8 4 4-4 4" />
      <path d="M12 8h8" />
      <path d="M12 12h8" />
      <path d="M12 16h8" />
    </svg>
  );
}

function CodeIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="m8 8-4 4 4 4" />
      <path d="m16 8 4 4-4 4" />
      <path d="m14 5-4 14" />
    </svg>
  );
}

function QuoteIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M6 11h4v4H6z" />
      <path d="M14 11h4v4h-4z" />
      <path d="M10 11V9a2 2 0 0 0-2-2" />
      <path d="M18 11V9a2 2 0 0 0-2-2" />
    </svg>
  );
}

const blockTypes = [
  { title: "Text", type: "paragraph", icon: TextIcon },
  { title: "Heading 1", type: "heading", props: { level: 1, isToggleable: false }, icon: HeadingIcon },
  { title: "Heading 2", type: "heading", props: { level: 2, isToggleable: false }, icon: HeadingIcon },
  { title: "Heading 3", type: "heading", props: { level: 3, isToggleable: false }, icon: HeadingIcon },
  { title: "Heading 4", type: "heading", props: { level: 4, isToggleable: false }, icon: HeadingIcon },
  { title: "Bulleted List", type: "bulletListItem", icon: BulletListIcon },
  { title: "Numbered List", type: "numberedListItem", icon: NumberedListIcon },
  { title: "To-do List", type: "checkListItem", icon: TodoListIcon },
  { title: "Toggle List", type: "toggleListItem", icon: ToggleListIcon },
  { title: "Code", type: "codeBlock", icon: CodeIcon },
  { title: "Quote", type: "quote", icon: QuoteIcon },
  { title: "Toggle Heading 1", type: "heading", props: { level: 1, isToggleable: true }, icon: HeadingIcon },
  { title: "Toggle Heading 2", type: "heading", props: { level: 2, isToggleable: true }, icon: HeadingIcon },
  { title: "Toggle Heading 3", type: "heading", props: { level: 3, isToggleable: true }, icon: HeadingIcon },
  { title: "Toggle Heading 4", type: "heading", props: { level: 4, isToggleable: true }, icon: HeadingIcon },
];

const colorOptions = [
  { label: "Auto", value: "default" },
  { label: "Gray", value: "gray", textColor: "var(--hl-gray-text)", bgColor: "var(--hl-gray-bg)" },
  { label: "Brown", value: "brown", textColor: "var(--hl-brown-text)", bgColor: "var(--hl-brown-bg)" },
  { label: "Red", value: "red", textColor: "var(--hl-red-text)", bgColor: "var(--hl-red-bg)" },
  { label: "Orange", value: "orange", textColor: "var(--hl-orange-text)", bgColor: "var(--hl-orange-bg)" },
  { label: "Yellow", value: "yellow", textColor: "var(--hl-yellow-text)", bgColor: "var(--hl-yellow-bg)" },
  { label: "Green", value: "green", textColor: "var(--hl-green-text)", bgColor: "var(--hl-green-bg)" },
  { label: "Blue", value: "blue", textColor: "var(--hl-blue-text)", bgColor: "var(--hl-blue-bg)" },
  { label: "Purple", value: "purple", textColor: "var(--hl-purple-text)", bgColor: "var(--hl-purple-bg)" },
  { label: "Pink", value: "pink", textColor: "var(--hl-pink-text)", bgColor: "var(--hl-pink-bg)" },
];

function getColorSwatchStyle(color, kind) {
  const isDefault = color.value === "default";
  if (kind === "text") {
    return {
      color: isDefault ? "var(--text-primary)" : color.textColor,
      border: "none",
      backgroundColor: "transparent",
      fontWeight: 700,
    };
  }
  return {
    backgroundColor: isDefault ? "transparent" : color.bgColor,
    color: "var(--text-primary)",
    border: isDefault ? "1px solid var(--border)" : "1px solid var(--border-focus)",
    fontWeight: 700,
  };
}

const dragMenuVersion = "menu-v5";
const turnIntoPanelId = "custom-drag-menu-turn-into";
const colorPanelId = "custom-drag-menu-colours";
const viewportMargin = 12;

function blockSupportsProp(editor, block, propName) {
  if (!block) return false;
  const blockSchema = editor.schema?.blockSchema;
  if (!blockSchema || !Object.hasOwn(blockSchema, block.type)) return true;
  const propSchema = blockSchema[block.type]?.propSchema;
  if (!propSchema) return true;
  return Object.hasOwn(propSchema, propName);
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches
  );

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 768px)");
    const handleChange = (event) => setIsMobile(event.matches);
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  return isMobile;
}

function ChevronLeftIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function CloseIcon(props) {
  return (
    <svg {...svgBase} {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function CustomDragHandleMenu() {
  const editor = useBlockNoteEditor();
  const isMobile = useIsMobile();
  const liveBlockId = useExtensionState(SideMenuExtension, {
    editor,
    selector: (state) => state?.blockId,
  });
  const [capturedBlockId] = useState(() => liveBlockId);
  const blockId = liveBlockId ?? capturedBlockId;
  const block = blockId ? editor.getBlock(blockId) : undefined;
  const supportsTextColor = blockSupportsProp(editor, block, "textColor");
  const supportsBackgroundColor = blockSupportsProp(editor, block, "backgroundColor");
  const supportsAnyColor = supportsTextColor || supportsBackgroundColor;

  const [showTurnInto, setShowTurnInto] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [submenuOffset, setSubmenuOffset] = useState(0);
  const activeView = showTurnInto ? "turn" : showColors ? "color" : "root";
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isMobile) return undefined;

    // Mantine schedules its own initial-focus callback after opening the menu.
    // Queue this focus move from an effect so it runs after that callback.
    let focusTimeoutId;
    const timeoutId = window.setTimeout(() => {
      // Run one more task later than Mantine's deferred initial-focus callback.
      focusTimeoutId = window.setTimeout(() => {
        const sheet = menuRef.current;
        const firstMenuItem = sheet?.querySelector(
          '[role="menu"] [role="menuitem"]:not([disabled])'
        );
        const firstAction = sheet?.querySelector(
          ".custom-sheet-body button:not([disabled])"
        );
        const firstFocusable = firstMenuItem ?? firstAction ?? sheet?.querySelector(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

        firstFocusable?.focus();
      }, 0);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(focusTimeoutId);
    };
  }, [activeView, isMobile]);
  const hostRef = useRef(null);
  const turnIntoPanelRef = useRef(null);
  const colorPanelRef = useRef(null);

  useLayoutEffect(() => {
    if (isMobile) return undefined;

    const updatePosition = () => {
      const panel = showTurnInto ? turnIntoPanelRef.current : colorPanelRef.current;
      const menu = menuRef.current;

      if (!panel || !menu) return;

      const preferredOffset = showColors ? 48 : 0;
      const menuRect = menu.getBoundingClientRect();
      const maxAvailableHeight = window.innerHeight - viewportMargin * 2;
      const measuredHeight = panel.getBoundingClientRect().height;
      const panelHeight = Math.min(measuredHeight || panel.scrollHeight, maxAvailableHeight);
      const preferredTop = menuRect.top + preferredOffset;
      const lowestTop = window.innerHeight - panelHeight - viewportMargin;
      const nextTop = Math.min(Math.max(preferredTop, viewportMargin), lowestTop);

      setSubmenuOffset(Math.round(nextTop - menuRect.top));
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    return () => window.removeEventListener("resize", updatePosition);
  }, [showTurnInto, showColors, isMobile]);

  const closeMenu = () => {
    setShowTurnInto(false);
    setShowColors(false);
    (hostRef.current ?? menuRef.current)?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    );
  };

  const getActiveBlock = () => (blockId ? editor.getBlock(blockId) : undefined);

  const updateBlockType = (blockType) => {
    const currentBlock = getActiveBlock();
    if (!currentBlock) return;
    editor.updateBlock(currentBlock.id, {
      type: blockType.type,
      ...(blockType.props ? { props: blockType.props } : {}),
    });
    closeMenu();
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
    const currentBlock = getActiveBlock();
    if (!currentBlock || !blockSupportsProp(editor, currentBlock, propName)) return;
    editor.updateBlock(currentBlock.id, {
      props: {
        [propName]: value,
      },
    });
    closeMenu();
    editor.focus();
  };

  const removeBlock = () => {
    const currentBlock = getActiveBlock();
    if (!currentBlock) return;
    const selectedBlocks = editor.getSelection()?.blocks;
    const blocksToRemove = selectedBlocks?.some((selectedBlock) => selectedBlock.id === currentBlock.id)
      ? selectedBlocks.map((selectedBlock) => selectedBlock.id)
      : [currentBlock.id];

    closeMenu();
    editor.removeBlocks(blocksToRemove);
  };

  if (isMobile && typeof document !== "undefined") {
    const stopPropagation = (event) => {
      event.stopPropagation();
    };
    const sheetTitle = activeView === "turn" ? "Turn into" : activeView === "color" ? "Colour" : "Block options";

    return (
      <>
        <span className="custom-sheet-marker" ref={hostRef} aria-hidden="true" />
        {createPortal(
          <div
            className="custom-sheet-overlay"
            data-menu-version={dragMenuVersion}
            onMouseDown={stopPropagation}
            onPointerDown={stopPropagation}
            onTouchStart={stopPropagation}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closeMenu();
              }
            }}
          >
            <button
              type="button"
              className="custom-sheet-backdrop"
              aria-label="Close block menu"
              onClick={closeMenu}
            />
            <div
              className="custom-sheet-panel"
              role="dialog"
              aria-modal="true"
              aria-label={sheetTitle}
              ref={menuRef}
              onKeyDown={(event) => {
                if (event.key !== "Tab") return;

                // Mantine's document-level handler otherwise cancels Tab because
                // the portaled sheet is outside its dropdown.
                event.stopPropagation();

                const focusable = Array.from(
                  event.currentTarget.querySelectorAll(
                    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                  )
                ).filter((element) => element.getAttribute("aria-hidden") !== "true");

                if (focusable.length === 0) {
                  event.preventDefault();
                  return;
                }

                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                const activeElement = document.activeElement;

                if (event.shiftKey && (activeElement === first || !event.currentTarget.contains(activeElement))) {
                  event.preventDefault();
                  last.focus();
                } else if (!event.shiftKey && (activeElement === last || !event.currentTarget.contains(activeElement))) {
                  event.preventDefault();
                  first.focus();
                }
              }}
            >
              <div className="custom-sheet-handle" aria-hidden="true" />
              <div className="custom-sheet-header">
                {activeView !== "root" ? (
                  <button
                    type="button"
                    className="custom-sheet-nav-btn"
                    onClick={() => {
                      setShowTurnInto(false);
                      setShowColors(false);
                    }}
                  >
                    <ChevronLeftIcon className="custom-drag-menu-icon" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span className="custom-sheet-title">{sheetTitle}</span>
                )}
                {activeView !== "root" && <span className="custom-sheet-title">{sheetTitle}</span>}
                <button
                  type="button"
                  className="custom-sheet-close-btn"
                  aria-label="Close"
                  onClick={closeMenu}
                >
                  <CloseIcon className="custom-drag-menu-icon" />
                </button>
              </div>

              <div
                className={
                  activeView === "color" && supportsTextColor && supportsBackgroundColor
                    ? "custom-sheet-body custom-sheet-color-grid"
                    : "custom-sheet-body"
                }
                id={activeView === "turn" ? turnIntoPanelId : activeView === "color" ? colorPanelId : undefined}
                role={activeView !== "root" ? "menu" : undefined}
              >
                {activeView === "root" && (
                  <>
                    <button
                      className="custom-sheet-item"
                      type="button"
                      aria-expanded={showTurnInto}
                      aria-controls={turnIntoPanelId}
                      onClick={() => {
                        setShowTurnInto(true);
                        setShowColors(false);
                      }}
                    >
                      <span className="custom-drag-menu-label">
                        <RefreshIcon className="custom-drag-menu-icon" />
                        Turn into
                      </span>
                      <ChevronRightIcon className="custom-drag-menu-chevron" />
                    </button>

                    {supportsAnyColor && (
                      <button
                        className="custom-sheet-item"
                        type="button"
                        aria-expanded={showColors}
                        aria-controls={colorPanelId}
                        onClick={() => {
                          setShowColors(true);
                          setShowTurnInto(false);
                        }}
                      >
                        <span className="custom-drag-menu-label">
                          <DropletIcon className="custom-drag-menu-icon" />
                          Colour
                        </span>
                        <ChevronRightIcon className="custom-drag-menu-chevron" />
                      </button>
                    )}

                    <button className="custom-sheet-item custom-sheet-item-danger" type="button" onClick={removeBlock}>
                      <span className="custom-drag-menu-label">
                        <TrashIcon className="custom-drag-menu-icon" />
                        Delete
                      </span>
                    </button>
                  </>
                )}

                {activeView === "turn" &&
                  blockTypes.map((blockType) => {
                    const Icon = blockType.icon;
                    return (
                      <button
                        className="custom-sheet-item custom-sheet-option"
                        type="button"
                        role="menuitem"
                        key={`${blockType.type}-${blockType.props?.level ?? ""}-${blockType.props?.isToggleable ? "toggle" : "plain"}`}
                        onClick={() => updateBlockType(blockType)}
                      >
                        <Icon className="custom-turn-icon" />
                        <span className="custom-sheet-option-label">{blockType.title}</span>
                        {isActiveBlockType(blockType) && <CheckIcon className="custom-color-check" />}
                      </button>
                    );
                  })}

                {activeView === "color" && (
                  <>
                    {supportsTextColor && (
                      <div className="custom-color-column">
                        <div className="custom-color-label">Text</div>
                        {colorOptions.map((color) => (
                            <button
                              className="custom-sheet-item custom-sheet-option"
                              type="button"
                              role="menuitem"
                              key={`text-${color.value}`}
                              onClick={() => updateBlockColor("textColor", color.value)}
                            >
                              <span className="custom-color-swatch" style={getColorSwatchStyle(color, "text")}>
                                A
                              </span>
                              <span className="custom-sheet-option-label">{color.label}</span>
                              {block?.props?.textColor === color.value && <CheckIcon className="custom-color-check" />}
                            </button>
                        ))}
                      </div>
                    )}

                    {supportsBackgroundColor && (
                      <div className="custom-color-column">
                        <div className="custom-color-label">Background</div>
                        {colorOptions.map((color) => (
                            <button
                              className="custom-sheet-item custom-sheet-option"
                              type="button"
                              role="menuitem"
                              key={`background-${color.value}`}
                              onClick={() => updateBlockColor("backgroundColor", color.value)}
                            >
                              <span className="custom-color-swatch" style={getColorSwatchStyle(color, "background")}>
                                A
                              </span>
                              <span className="custom-sheet-option-label">{color.label}</span>
                              {block?.props?.backgroundColor === color.value && <CheckIcon className="custom-color-check" />}
                            </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
      </>
    );
  }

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
          <RefreshIcon className="custom-drag-menu-icon" />
          Turn into
        </span>
        <ChevronRightIcon className={showTurnInto ? "custom-drag-menu-chevron open" : "custom-drag-menu-chevron"} />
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
                key={`${blockType.type}-${blockType.props?.level ?? ""}-${blockType.props?.isToggleable ? "toggle" : "plain"}`}
                onClick={() => updateBlockType(blockType)}
              >
                <Icon className="custom-turn-icon" />
                <span>{blockType.title}</span>
                {isActiveBlockType(blockType) && <CheckIcon className="custom-color-check" />}
              </button>
            );
          })}
        </div>
      )}

      {supportsAnyColor && (
        <>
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
              <DropletIcon className="custom-drag-menu-icon" />
              Colour
            </span>
            <ChevronRightIcon className={showColors ? "custom-drag-menu-chevron open" : "custom-drag-menu-chevron"} />
          </button>

          {showColors && (
            <div
              className="custom-submenu-panel custom-color-panel"
              id={colorPanelId}
              role="menu"
              ref={colorPanelRef}
              style={{ "--submenu-offset-y": `${submenuOffset}px` }}
            >
              {supportsTextColor && (
                <div className="custom-color-column">
                  <div className="custom-color-label">Text</div>
                  {colorOptions.map((color) => (
                      <button
                        className="custom-color-item"
                        type="button"
                        role="menuitem"
                        key={`text-${color.value}`}
                        onClick={() => updateBlockColor("textColor", color.value)}
                      >
                        <span className="custom-color-swatch" style={getColorSwatchStyle(color, "text")}>
                          A
                        </span>
                        <span>{color.label}</span>
                        {block?.props?.textColor === color.value && <CheckIcon className="custom-color-check" />}
                      </button>
                  ))}
                </div>
              )}

              {supportsBackgroundColor && (
                <div className="custom-color-column">
                  <div className="custom-color-label">Background</div>
                  {colorOptions.map((color) => (
                      <button
                        className="custom-color-item"
                        type="button"
                        role="menuitem"
                        key={`background-${color.value}`}
                        onClick={() => updateBlockColor("backgroundColor", color.value)}
                      >
                        <span className="custom-color-swatch" style={getColorSwatchStyle(color, "background")}>
                          A
                        </span>
                        <span>{color.label}</span>
                        {block?.props?.backgroundColor === color.value && <CheckIcon className="custom-color-check" />}
                      </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <button className="custom-drag-menu-item" type="button" onClick={removeBlock}>
        <span className="custom-drag-menu-label">
          <TrashIcon className="custom-drag-menu-icon" />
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
