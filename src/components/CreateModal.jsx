import { useState, useEffect, useRef } from "react";
import Icon from "./Icon";

export default function CreateModal({ onClose, tree, onCreate, initialType = "file", initialTarget = "root", nameOnly = false }) {
  const [type, setType] = useState(initialType === "folder" ? "folder" : "file");
  const [name, setName] = useState("");
  const [target, setTarget] = useState(initialTarget);
  const [locationOpen, setLocationOpen] = useState(false);
  const nameRef = useRef(null);
  const dialogRef = useRef(null);
  const locationGroupRef = useRef(null);
  const locationTriggerRef = useRef(null);
  const focusOptionOnOpenRef = useRef(false);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    nameRef.current?.focus();

    return () => {
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  useEffect(() => {
    const getFocusableElements = () => dialogRef.current?.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    ) || [];

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (locationOpen) {
          setLocationOpen(false);
          locationTriggerRef.current?.focus();
          return;
        }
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
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, locationOpen]);

  useEffect(() => {
    if (!locationOpen) return;

    if (focusOptionOnOpenRef.current) {
      focusOptionOnOpenRef.current = false;
      const targetOption =
        locationGroupRef.current?.querySelector('[role="option"][aria-selected="true"]') ||
        locationGroupRef.current?.querySelector('[role="option"]');
      targetOption?.focus();
    }

    const handlePointerDown = (event) => {
      if (!locationGroupRef.current?.contains(event.target)) {
        setLocationOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [locationOpen]);

  const folders = [];
  function collectFolders(nodes) {
    for (const n of nodes) {
      if (n.type === "folder") {
        folders.push(n);
        if (n.children) collectFolders(n.children);
      }
    }
  }
  if (!nameOnly) collectFolders(tree);

  const locationOptions = [{ id: "root", name: "Workspace Root" }, ...folders];
  const selectedLocation = locationOptions.find((option) => option.id === target) || locationOptions[0];

  const handleCreate = () => {
    if (!name.trim()) return;
    onCreate({ type, name: name.trim(), target });
    onClose();
  };

  const handleOptionKeyDown = (event, index) => {
    const options = locationGroupRef.current?.querySelectorAll('[role="option"]');
    if (!options || options.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      options[(index + 1) % options.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      options[(index - 1 + options.length) % options.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      options[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      options[options.length - 1].focus();
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={nameOnly ? undefined : "create-modal-title"}
      aria-label={nameOnly ? (type === "file" ? "Create new file" : "Create new folder") : undefined}
    >
      <button
        type="button"
        aria-label="Close modal"
        tabIndex={-1}
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "transparent", border: 0, padding: 0, zIndex: 0 }}
      />
      <div
        ref={dialogRef}
        className="modal-content"
        style={{ position: "relative", zIndex: 1, ...(nameOnly ? { padding: 20 } : undefined) }}
      >
        {!nameOnly && (
          <>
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
          </>
        )}

        <div className="form-group" style={nameOnly ? { marginBottom: 0 } : undefined}>
          <label htmlFor="create-item-name">Name</label>
          <input
            id="create-item-name"
            ref={nameRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreate();
            }}
            placeholder={type === "file" ? "e.g., Ideas, Notes, Tasks..." : "e.g., Personal, Work..."}
            className="text-input"
            maxLength={200}
          />
        </div>

        {!nameOnly && (
          <div className="form-group" ref={locationGroupRef}>
            <label id="create-item-location-label" htmlFor="create-item-location">Location</label>
            <button
              type="button"
              id="create-item-location"
              ref={locationTriggerRef}
              role="combobox"
              aria-haspopup="listbox"
              aria-expanded={locationOpen}
              aria-controls={locationOpen ? "create-item-location-listbox" : undefined}
              aria-labelledby="create-item-location-label create-item-location"
              data-value={selectedLocation.id}
              className="select-input custom-select-trigger"
              onClick={() => setLocationOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  focusOptionOnOpenRef.current = true;
                  if (locationOpen) {
                    const targetOption =
                      locationGroupRef.current?.querySelector('[role="option"][aria-selected="true"]') ||
                      locationGroupRef.current?.querySelector('[role="option"]');
                    targetOption?.focus();
                  } else {
                    setLocationOpen(true);
                  }
                }
              }}
            >
              <span className="custom-select-value">{selectedLocation.name}</span>
              <Icon name="chevronDown" size={16} className={`custom-select-chevron ${locationOpen ? "open" : ""}`} />
            </button>

            {locationOpen && (
              <div
                id="create-item-location-listbox"
                role="listbox"
                aria-labelledby="create-item-location-label"
                className="custom-select-listbox"
              >
                {locationOptions.map((option, index) => {
                  const isSelected = option.id === selectedLocation.id;
                  return (
                    <button
                      type="button"
                      key={option.id}
                      role="option"
                      aria-selected={isSelected}
                      className={`custom-select-option ${isSelected ? "selected" : ""}`}
                      onClick={() => {
                        setTarget(option.id);
                        setLocationOpen(false);
                        locationTriggerRef.current?.focus();
                      }}
                      onKeyDown={(event) => handleOptionKeyDown(event, index)}
                    >
                      <span className="custom-select-option-label">{option.name}</span>
                      <span className={`custom-radio ${isSelected ? "checked" : ""}`} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="modal-actions" style={nameOnly ? { marginTop: 16 } : undefined}>
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="button" onClick={handleCreate} disabled={!name.trim()} className="btn-primary">Create {type}</button>
        </div>
      </div>
    </div>
  );
}
