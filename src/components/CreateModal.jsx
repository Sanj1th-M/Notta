import { useState, useEffect, useRef } from "react";
import Icon from "./Icon";

export default function CreateModal({ onClose, tree, onCreate }) {
  const [type, setType] = useState("file");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("root");
  const nameRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    nameRef.current?.focus();

    const getFocusableElements = () => dialogRef.current?.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    ) || [];

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const focusIsInside = dialogRef.current?.contains(document.activeElement);

      if (event.shiftKey && (!focusIsInside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!focusIsInside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [onClose]);

  const folders = [];
  function collectFolders(nodes) {
    for (const n of nodes) {
      if (n.type === "folder") {
        folders.push(n);
        if (n.children) collectFolders(n.children);
      }
    }
  }
  collectFolders(tree);

  const handleCreate = () => {
    if (!name.trim()) return;
    onCreate({ type, name: name.trim(), target });
    onClose();
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="create-modal-title">
      <button
        type="button"
        aria-label="Close modal"
        tabIndex={-1}
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "transparent", border: 0, padding: 0, zIndex: 0 }}
      />
      <div ref={dialogRef} className="modal-content" style={{ position: "relative", zIndex: 1 }}>
        <div className="modal-header">
          <h3 id="create-modal-title">Create new item</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
        </div>

        <div className="segmented-control" style={{ position: "relative", zIndex: 1 }}>
          <div className="segmented-indicator" style={{ transform: type === "file" ? "translateX(0)" : "translateX(100%)" }} />
          {["file", "folder"].map((t) => (
            <button type="button" key={t} onClick={() => setType(t)} className={type === t ? "active" : ""}>
              <Icon name={t === "file" ? "fileText" : "folder"} size={14} />
              <span>{t.charAt(0).toUpperCase() + t.slice(1)}</span>
            </button>
          ))}
        </div>

        <div className="form-group">
          <label htmlFor="create-item-name">Name</label>
          <input id="create-item-name" ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); if (e.key === "Escape") onClose(); }} placeholder={type === "file" ? "e.g., Ideas, Notes, Tasks..." : "e.g., Personal, Work..."} className="text-input" maxLength={200} />
        </div>

        <div className="form-group">
          <label htmlFor="create-item-location">Location</label>
          <select id="create-item-location" value={target} onChange={(e) => setTarget(e.target.value)} className="select-input">
            <option value="root">Workspace Root</option>
            {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="button" onClick={handleCreate} disabled={!name.trim()} className="btn-primary">Create {type}</button>
        </div>
      </div>
    </div>
  );
}
