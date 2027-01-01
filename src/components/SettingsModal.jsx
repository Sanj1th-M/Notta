import { useEffect } from "react";
import Icon from "./Icon";

export default function SettingsModal({ onClose, theme, setTheme }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "transparent", border: 0, padding: 0, zIndex: 0 }}
      />
      <div className="modal-content" style={{ position: "relative", zIndex: 1 }}>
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
