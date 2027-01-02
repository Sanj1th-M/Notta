import { useEffect, useRef } from "react";
import Icon from "./Icon";

export default function ConfirmDeleteModal({ node, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    cancelRef.current?.focus();

    return () => {
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  useEffect(() => {
    const getFocusableElements = () => dialogRef.current?.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ) || [];

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCancel();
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
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  if (!node) return null;

  const isFolder = node.type === "folder";
  const hasChildren = isFolder && Array.isArray(node.children) && node.children.length > 0;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
      <button
        type="button"
        aria-label="Close modal"
        tabIndex={-1}
        onClick={onCancel}
        style={{ position: "fixed", inset: 0, background: "transparent", border: 0, padding: 0, zIndex: 0 }}
      />
      <div ref={dialogRef} className="modal-content" style={{ position: "relative", zIndex: 1 }}>
        <div className="modal-header" style={{ marginBottom: 12 }}>
          <h3 id="delete-modal-title">{isFolder ? "Delete folder?" : "Delete note?"}</h3>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="modal-description">
          Are you sure you want to delete <strong>&ldquo;{node.name}&rdquo;</strong>?
          {hasChildren ? " All items inside this folder will also be deleted." : ""}
        </p>

        <div className="modal-actions" style={{ marginTop: 24 }}>
          <button type="button" ref={cancelRef} onClick={onCancel} className="btn-secondary">Cancel</button>
          <button type="button" onClick={onConfirm} className="btn-danger-solid">Delete</button>
        </div>
      </div>
    </div>
  );
}
