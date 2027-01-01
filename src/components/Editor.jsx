import { useState, useEffect, useCallback, useRef } from "react";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import Icon from "./Icon";
import { CustomSideMenu } from "./editor/CustomSideMenu";
import GooeyLoader from "./GooeyLoader";

const BLOCKNOTE_CONTENT_PREFIX = "nottaa:blocknote:v1:";

export default function Editor({ node, onSave, onToggleSidebar, theme }) {
  const [titleState, setTitleState] = useState({ nodeId: node.id, nodeName: node.name, value: node.name });
  const titleSynced = titleState.nodeId === node.id && titleState.nodeName === node.name;
  const title = titleSynced ? titleState.value : node.name;
  const setTitle = (value) => setTitleState({ nodeId: node.id, nodeName: node.name, value });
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

        const storedContent = node.content || "";
        let blocks;

        if (storedContent.startsWith(BLOCKNOTE_CONTENT_PREFIX)) {
          const storedDocument = JSON.parse(storedContent.slice(BLOCKNOTE_CONTENT_PREFIX.length));
          if (!storedDocument || !Array.isArray(storedDocument.document)) {
            throw new Error("Invalid saved BlockNote document");
          }
          blocks = storedDocument.document;
        } else {
          // Existing notes are Markdown; continue loading them for backward compatibility.
          blocks = await editor.tryParseMarkdownToBlocks(storedContent);
        }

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
      const markdown = await editor.blocksToMarkdownLossy(editor.document);
      const content = BLOCKNOTE_CONTENT_PREFIX + JSON.stringify({
        document: editor.document,
        markdown,
      });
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

      {saveError && (
        <div role="alert" style={{ padding: "8px 16px", fontSize: "13px", background: "var(--bg-hover)", borderBottom: "1px solid var(--border)", color: "var(--text-primary)" }}>
          Save failed — changes are not persisted yet.
        </div>
      )}

      <div className="editor-title-wrapper">
        <input value={title} onChange={(e) => { setTitle(e.target.value); setIsSaved(false); }} className="editor-title" placeholder="Untitled note" maxLength={200} />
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
        <span className="dot" style={{ marginLeft: "auto" }}></span><span className="shortcut">Save: ⌘S</span>
      </div>
    </div>
  );
}
