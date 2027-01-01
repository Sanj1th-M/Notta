import { useState, useEffect, useCallback, useRef } from "react";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import Icon from "./Icon";
import { CustomSideMenu } from "./editor/CustomSideMenu";
import GooeyLoader from "./GooeyLoader";

function stripMatchingTitleHeading(markdown, title) {
  const trimmedTitle = title.trim();
  if (!markdown || !trimmedTitle) return markdown || "";

  const escapedTitle = trimmedTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const leadingTitleHeading = new RegExp(`^\\s*#\\s+${escapedTitle}\\s*(?:\\r?\\n){1,2}`, "i");
  return markdown.replace(leadingTitleHeading, "");
}

export default function Editor({ node, onSave, onToggleSidebar, theme }) {
  const [title, setTitle] = useState(node.name);
  const [isSaved, setIsSaved] = useState(true);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const editorMountedRef = useRef(false);
  const editor = useCreateBlockNote();

  // Mark editor as mounted after first render so replaceBlocks is safe to call
  useEffect(() => {
    editorMountedRef.current = true;
    return () => { editorMountedRef.current = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadContent() {
      try {
        // Wait one tick to ensure the editor DOM is fully initialized
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (!isMounted) return;

        setTitle(node.name);
        setIsSaved(true);
        setReady(false);
        setLoadError(false);
        setSaveError(false);

        const content = stripMatchingTitleHeading(node.content, node.name);
        const blocks = await editor.tryParseMarkdownToBlocks(content);
        if (isMounted && editorMountedRef.current) {
          editor.replaceBlocks(editor.document, blocks);
          setReady(true);
        }
      } catch (e) {
        console.error("Failed to parse markdown:", e);
        if (isMounted) {
          setLoadError(true);
          setReady(true);
        }
      }
    }
    void loadContent();
    return () => { isMounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id, editor]);

  const save = useCallback(async () => {
    if (isSaved || !ready || loadError) return;
    try {
      const content = await editor.blocksToMarkdownLossy(editor.document);
      const saved = await onSave(node.id, title, content);
      if (saved !== false) {
        setIsSaved(true);
        setSaveError(false);
      } else {
        setSaveError(true);
      }
    } catch (e) {
      console.error(e);
      setSaveError(true);
    }
  }, [node.id, title, onSave, editor, ready, isSaved, loadError]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [save]);

  return (
    <div className="editor-container fade-in">
      <div className="editor-toolbar">
        <div className="toolbar-left">
          <button className="mobile-menu-btn" onClick={onToggleSidebar} aria-label="Open sidebar"><Icon name="menu" size={20} /></button>
        </div>
      <div className="toolbar-right">
          <button onClick={save} className={`btn-primary ${isSaved ? "saved" : ""}`}>{isSaved ? "Saved" : "Save"}</button>
        </div>
      </div>

      <div className="editor-title-wrapper">
        <input value={title} onChange={(e) => { setTitle(e.target.value); setIsSaved(false); }} className="editor-title" placeholder="Untitled note" />
      </div>

      <div className="editor-body">
        {loadError ? (
          <div role="alert" style={{ padding: "24px", color: "var(--text-secondary)" }}>
            Could not load this note&apos;s content safely. Editing is disabled to prevent overwriting your saved data.
          </div>
        ) : ready ? (
          <BlockNoteView editor={editor} theme={theme} sideMenu={false} onChange={() => { setIsSaved(false); }}>
            <CustomSideMenu />
          </BlockNoteView>
        ) : (
          <div className="editor-loader">
            <GooeyLoader label="Loading editor" />
          </div>
        )}
      </div>

      <div className="editor-footer">
        {saveError && (
          <span role="alert" style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
            Save failed — changes are not persisted yet.
          </span>
        )}
        <span className="dot" style={{ marginLeft: "auto" }}></span><span className="shortcut">Save: ⌘S</span>
      </div>
    </div>
  );
}
