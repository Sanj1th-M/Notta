import { useState } from "react";
import { MAX_DEPTH } from "../utils";
import Icon from "./Icon";
import InlineInput from "./InlineInput";

export default function TreeNode({ node, depth, selectedId, onSelect, onUpdate, onDelete, onAddFile, onAddFolder, closeMobileSidebar }) {
  const [renaming, setRenaming] = useState(false);
  const isSelected = selectedId === node.id;
  const isFolder = node.type === "folder";
  const atMaxDepth = depth >= MAX_DEPTH;

  const indent = depth * 12;

  const handleSelect = () => {
    if (isFolder) {
      onUpdate(node.id, (n) => ({ ...n, expanded: !n.expanded }));
    } else {
      onSelect(node.id);
      if (closeMobileSidebar) closeMobileSidebar();
    }
  };

  return (
    <div className="tree-node-wrapper">
      <div
        role="button"
        tabIndex={0}
        className={`tree-node ${isSelected ? "selected" : ""}`}
        onClick={handleSelect}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            handleSelect();
          }
        }}
        style={{ paddingLeft: `${indent + 12}px` }}
      >
        <span className="tree-node-chevron">
          {isFolder ? (node.expanded ? <Icon name="chevronDown" size={14} /> : <Icon name="chevronRight" size={14} />) : null}
        </span>
        <span className="tree-node-icon">
          {isFolder ? (node.expanded ? <Icon name="folderOpen" size={16} /> : <Icon name="folder" size={16} />) : <Icon name="file" size={16} />}
        </span>
        <span className="tree-node-name">
          {renaming ? (
            <InlineInput defaultValue={node.name} placeholder="Name..." onConfirm={(name) => { onUpdate(node.id, (n) => ({ ...n, name })); setRenaming(false); }} onCancel={() => setRenaming(false)} />
          ) : (node.name)}
        </span>
        {!renaming && (
          <span className="tree-node-actions">
            {isFolder && (
              <>
                <button type="button" disabled={atMaxDepth} title={atMaxDepth ? "Maximum folder depth reached" : "New file"} aria-label="New file" onClick={(e) => { e.stopPropagation(); if (!atMaxDepth) onAddFile(node.id); }} className="action-btn"><Icon name="fileText" size={12} /></button>
                <button type="button" disabled={atMaxDepth} title={atMaxDepth ? "Maximum folder depth reached" : "New folder"} aria-label="New folder" onClick={(e) => { e.stopPropagation(); if (!atMaxDepth) onAddFolder(node.id); }} className="action-btn"><Icon name="folder" size={12} /></button>
              </>
            )}
            <button type="button" title="Rename" aria-label="Rename" onClick={(e) => { e.stopPropagation(); setRenaming(true); }} className="action-btn"><Icon name="edit" size={12} /></button>
            <button type="button" title="Delete" aria-label="Delete" onClick={(e) => { e.stopPropagation(); onDelete(node.id); }} className="action-btn btn-danger"><Icon name="trash" size={12} /></button>
          </span>
        )}
      </div>

      <div className="tree-children" style={{ height: isFolder && node.expanded ? "auto" : 0, opacity: isFolder && node.expanded ? 1 : 0 }}>
        {isFolder && node.expanded && node.children?.length > 0 && (
          <div>
            {node.children.map((child) => (
              <TreeNode key={child.id} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} onUpdate={onUpdate} onDelete={onDelete} onAddFile={onAddFile} onAddFolder={onAddFolder} closeMobileSidebar={closeMobileSidebar} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
