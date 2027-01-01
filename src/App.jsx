import { useState, useEffect, useCallback } from "react";
import "./App.css";

import { findNode, updateNode, deleteNode, addNodeToFolder, generateId, sanitizeTree, sanitizeName } from "./utils";
import Icon from "./components/Icon";
import NottaaLogo from "./components/NottaaLogo";
import TreeNode from "./components/TreeNode";
import CreateModal from "./components/CreateModal";
import Editor from "./components/Editor";
import EmptyState from "./components/EmptyState";
import SettingsModal from "./components/SettingsModal";
import ErrorBoundary from "./components/ErrorBoundary";

const defaultTree = [
  {
    id: "folder-1",
    type: "folder",
    name: "Getting Started",
    expanded: true,
    children: [
      {
        id: "file-1",
        type: "file",
        name: "Welcome",
        content:
          "This is your local workspace. Your notes are saved in this browser.\n\n- Use the `+` buttons to add items\n- Click any file to open it\n- Edit with basic markdown\n- Works beautifully on mobile devices\n\nEnjoy writing!",
      },
      {
        id: "file-2",
        type: "file",
        name: "To-do list",
        content:
          "# Projects\n\n- [ ] Create a note\n- [ ] Organize folders\n- [x] Responsive layout\n- [x] Local saving",
      }
    ],
  },
];

const localWorkspaceKey = "nottaa:workspace:local";

function loadLocalWorkspace() {
  try {
    const raw = localStorage.getItem(localWorkspaceKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sanitizeTree(parsed) : null;
  } catch (error) {
    console.warn("Could not load the local workspace:", error);
    return null;
  }
}

function saveLocalWorkspace(nextTree) {
  try {
    localStorage.setItem(localWorkspaceKey, JSON.stringify(nextTree));
    return true;
  } catch (error) {
    console.warn("Could not save the local workspace:", error);
    return false;
  }
}

export default function App() {
  const [tree, setTree] = useState(() => loadLocalWorkspace() || defaultTree);
  const [selectedId, setSelectedId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      const storedTheme = localStorage.getItem("theme");
      return (storedTheme === "dark" || storedTheme === "light") ? storedTheme : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("theme", theme);
    } catch (error) {
      console.warn("Could not save theme preference:", error);
    }
    document.documentElement.classList.toggle("dark-theme", theme === "dark");
    document.body.classList.toggle("dark-theme", theme === "dark");
  }, [theme]);

  const syncTree = useCallback((newTree) => {
    const cleanTree = sanitizeTree(newTree);
    setTree(cleanTree);
    const saved = saveLocalWorkspace(cleanTree);
    setStorageError(!saved);
    return Promise.resolve(saved);
  }, []);

  useEffect(() => {
    const handleResize = () => { if (window.innerWidth >= 768) setSidebarOpen(false); };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const selectedNode = selectedId ? findNode(tree, selectedId) : null;

  const handleUpdate = useCallback((id, updater) => { void syncTree(updateNode(tree, id, updater)); }, [tree, syncTree]);
  const handleDelete = useCallback((id) => { if (selectedId === id) setSelectedId(null); void syncTree(deleteNode(tree, id)); }, [selectedId, tree, syncTree]);
  const handleAddFile = useCallback((folderId) => {
    const newFile = { id: generateId(), type: "file", name: "Untitled Note", content: "" };
    const nextTree = addNodeToFolder(tree, folderId, newFile);
    if (!findNode(nextTree, newFile.id)) return;
    void syncTree(nextTree);
    setSelectedId(newFile.id);
  }, [tree, syncTree]);
  const handleAddFolder = useCallback((folderId) => {
    const newFolder = { id: generateId(), type: "folder", name: "New Folder", expanded: true, children: [] };
    const nextTree = addNodeToFolder(tree, folderId, newFolder);
    if (!findNode(nextTree, newFolder.id)) return;
    void syncTree(nextTree);
  }, [tree, syncTree]);

  const handleCreate = ({ type, name, target }) => {
    const safeName = sanitizeName(name);
    const newNode = type === "file"
      ? { id: generateId(), type: "file", name: safeName, content: "" }
      : { id: generateId(), type: "folder", name: safeName, expanded: true, children: [] };

    if (target === "root") {
      void syncTree([...tree, newNode]);
      if (type === "file") setSelectedId(newNode.id);
      return;
    }

    const targetNode = findNode(tree, target);
    if (!targetNode || targetNode.type !== "folder") return;

    const nextTree = addNodeToFolder(tree, target, newNode);
    if (!findNode(nextTree, newNode.id)) return;

    void syncTree(nextTree);
    if (type === "file") setSelectedId(newNode.id);
  };

  const handleSave = useCallback((id, name, content) => {
    if (typeof content !== "string" || content.length > 1_000_000) {
      return Promise.resolve(false);
    }
    return syncTree(updateNode(tree, id, (node) => ({ ...node, name, content })));
  }, [tree, syncTree]);

  return (
    <div className="layout">
      {sidebarOpen && <button type="button" className="sidebar-backdrop fade-in" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} style={{ border: 0, padding: 0 }} />}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="profile-dropdown-container">
            <button type="button" className="workspace-title desktop-only" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen(!profileMenuOpen)} style={{ cursor: "pointer", background: "transparent", border: 0, padding: 0, font: "inherit", color: "inherit" }}>
              <NottaaLogo size={20} style={{ flexShrink: 0 }} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "130px" }}>Nottaa</span>
              <Icon name="chevronDown" size={14} />
            </button>
            <div className="workspace-title mobile-only" style={{ cursor: "default" }}>
              <NottaaLogo size={20} style={{ flexShrink: 0 }} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "130px" }}>Nottaa</span>
            </div>
            {profileMenuOpen && (
              <div className="desktop-only">
                <button type="button" className="dropdown-overlay" aria-label="Close menu" onClick={() => setProfileMenuOpen(false)} style={{ border: 0, padding: 0, background: "transparent" }} />
                <div className="profile-dropdown">
                  <div className="profile-dropdown-actions">
                    <button className="dropdown-item" onClick={() => { setShowSettingsModal(true); setProfileMenuOpen(false); }}><Icon name="settings" size={14} /> Settings</button>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={() => setShowModal(true)} title="New item" className="icon-btn"><Icon name="plus" size={18} /></button>
          </div>
        </div>

        <div className="sidebar-content">
          {tree.length === 0 && (
            <div className="tree-empty">
              <p>Workspace is empty.</p>
              <button className="btn-text" onClick={() => setShowModal(true)}>Create something</button>
            </div>
          )}
          {tree.map((node) => (
            <TreeNode key={node.id} node={node} depth={0} selectedId={selectedId} onSelect={setSelectedId} onUpdate={handleUpdate} onDelete={handleDelete} onAddFile={handleAddFile} onAddFolder={handleAddFolder} closeMobileSidebar={() => window.innerWidth < 768 && setSidebarOpen(false)} />
          ))}
        </div>

        <div className="sidebar-footer mobile-only" style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", flexShrink: 0, background: "var(--bg-sidebar)" }}>
          <button className="dropdown-item" onClick={() => { setShowSettingsModal(true); setSidebarOpen(false); }}>
            <Icon name="settings" size={16} />
            <span style={{ marginLeft: "4px", fontSize: "14px", fontWeight: "500", color: "var(--text-primary)" }}>Settings</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        {storageError && (
          <div role="alert" style={{ padding: "8px 16px", fontSize: "13px", background: "var(--bg-hover)", borderBottom: "1px solid var(--border)", color: "var(--text-primary)" }}>
            Could not save changes locally. Browser storage may be full or restricted.
          </div>
        )}
        <ErrorBoundary key={selectedNode?.id}>
          {selectedNode?.type === "file" ? <Editor key={selectedNode.id} node={selectedNode} onSave={handleSave} onToggleSidebar={() => setSidebarOpen(true)} theme={theme} /> : <EmptyState onNew={() => setShowModal(true)} onToggleSidebar={() => setSidebarOpen(true)} />}
        </ErrorBoundary>
      </main>

      {showModal && <CreateModal tree={tree} onClose={() => setShowModal(false)} onCreate={handleCreate} />}
      {showSettingsModal && <SettingsModal onClose={() => setShowSettingsModal(false)} theme={theme} setTheme={setTheme} />}
    </div>
  );
}
