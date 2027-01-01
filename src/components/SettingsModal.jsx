import { useEffect, useRef } from "react";
import Icon from "./Icon";

export default function SettingsModal({ onClose, theme, setTheme }) {
  const contentRef = useRef(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const getFocusableElements = () => contentRef.current?.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ) || [];
    getFocusableElements()[0]?.focus();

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
      const focusIsInside = contentRef.current?.contains(document.activeElement);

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

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "transparent", border: 0, padding: 0, zIndex: 0 }}
      />
      <div ref={contentRef} className="modal-content" style={{ position: "relative", zIndex: 1 }}>
        <div className="modal-header">
          <h3 id="settings-modal-title">Settings</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="form-group" style={{ marginTop: 24 }}>
          <span
            id="settings-theme-label"
            style={{ display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 8 }}
          >
            Appearance Theme
          </span>
          <div className="segmented-control" role="group" aria-labelledby="settings-theme-label" style={{ marginBottom: 0, position: "relative", zIndex: 1 }}>
            <div className="segmented-indicator" style={{ transform: theme === "light" ? "translateX(0)" : "translateX(100%)" }} />
            <button type="button" className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")}>
              <span>Light Mode</span>
            </button>
            <button type="button" className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}>
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        <div className="modal-actions" style={{ justifyContent: "flex-end", alignItems: "center", display: "flex" }}>
          <button type="button" onClick={onClose} className="btn-primary" style={{ minWidth: 100, justifyContent: "center" }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
