export default function AdminNavbar({ search, onSearchChange, onMenuClick, adminName, adminInitials }) {
  return (
    <header className="admin-topbar">
      <button className="mobile-menu" type="button" aria-label="Open admin menu" onClick={onMenuClick}>Menu</button>
      <div className="breadcrumb">Admin <span>/</span> <strong>Workspace</strong></div>
      <div className="topbar-actions">
        <label className="global-search"><span aria-hidden="true">Search</span><input aria-label="Search this page" placeholder="Search this page..." value={search} onChange={event => onSearchChange(event.target.value)} /></label>
        <span className="top-avatar" aria-label={adminName}>{adminInitials}</span>
      </div>
    </header>
  );
}
