const navigation = [
  { label: 'Overview', icon: 'OV' },
  { label: 'Products', icon: 'PR' },
  { label: 'Prices', icon: 'PH' },
  { label: 'Users', icon: 'US' },
  { label: 'Reports', icon: 'RE' },
];

export default function AdminSidebar({ activePage, isOpen, pendingPriceCount = 0, pendingProductCount = 0, adminName, adminInitials, onNavigate, onClose }) {
  return (
    <>
      {isOpen && <button className="sidebar-scrim" type="button" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`admin-sidebar ${isOpen ? 'is-open' : ''}`}>
        <a className="brand" href="#overview" onClick={() => onNavigate('Overview')}>
          <span className="brand-mark">um</span>
          <span className="brand-name">UyMahal<small>ADMIN</small></span>
        </a>
        <p className="workspace-label">ADMIN MENU</p>
        <nav className="side-nav" aria-label="Admin navigation">
          {navigation.map(({ label, icon }) => (
            <button className={`nav-item ${activePage === label ? 'active' : ''}`} key={label} type="button" aria-current={activePage === label ? 'page' : undefined} onClick={() => onNavigate(label)}>
              <span className="nav-icon" aria-hidden="true">{icon}</span><span>{label}</span>
              {label === 'Products' && pendingProductCount > 0 && <span className="nav-count">{pendingProductCount}</span>}
              {label === 'Prices' && pendingPriceCount > 0 && <span className="nav-count">{pendingPriceCount}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <section className="help-card"><strong>Need a hand?</strong><p>Have a question? Send a note to the UyMahal team.</p><a href="mailto:support@uymahal.local">Contact support <span aria-hidden="true">-&gt;</span></a></section>
          <div className="profile-button"><span className="avatar">{adminInitials}</span><span className="profile-text"><strong>{adminName}</strong><small>Administrator</small></span></div>
        </div>
      </aside>
    </>
  );
}
