import Icon from "./Icon";
import NottaaLogo from "./NottaaLogo";

export default function EmptyState({ onNew, onToggleSidebar }) {
  return (
    <div className="empty-state-container fade-in">
      <div className="empty-state-header mobile-only">
        <button className="mobile-menu-btn" onClick={onToggleSidebar} aria-label="Open sidebar"><Icon name="menu" size={20} /></button>
      </div>
      <div className="empty-state">
        <div className="empty-icon"><NottaaLogo size={56} /></div>
        <h2>No file selected</h2>
        <p>Select a file from the sidebar or create a new one to get started.</p>
        <button onClick={onNew} className="btn-primary"><Icon name="plus" size={16} /> Create New File</button>
      </div>
    </div>
  );
}
