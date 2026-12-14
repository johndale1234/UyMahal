import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";

function AdminShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 3 19 6v5c0 4.7-2.9 8-7 10-4.1-2-7-5.3-7-10V6l7-3Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="m9 12 2 2 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const sidebarIcons = {
  home: (
    <>
      <path d="m3.5 10 8.5-6.5 8.5 6.5v9a1.5 1.5 0 0 1-1.5 1.5h-5v-6h-4v6H5A1.5 1.5 0 0 1 3.5 19z" />
    </>
  ),
  products: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    </>
  ),
  stores: (
    <>
      <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
      <path d="M9 20v-6h6v6M3 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2 2 0 0 0 4 0" />
    </>
  ),
  compare: (
    <>
      <path d="M7 4v16m0-16L4 7m3-3 3 3M17 20V4m0 16 3-3m-3 3-3-3" />
      <path d="M4 12h16" />
    </>
  ),
  history: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2M4 5.5V9h3.5" />
    </>
  ),
  basket: (
    <>
      <path d="m3 9 2 11h14l2-11H3Z" />
      <path d="m8 9 4-5 4 5M8 12v5m4-5v5m4-5v5" />
    </>
  ),
  addPrice: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v8m-4-4h8" />
    </>
  ),
};

function SidebarIcon({ name }) {
  return (
    <span className="nav-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {sidebarIcons[name]}
      </svg>
    </span>
  );
}

function SideBar({ user, onLogout, basketCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleButtonRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      <header className="mobile-navbar navbar navbar-dark">
        <NavLink to="/" className="navbar-brand" onClick={closeMenu}>
          <img src="/uymahal-logo.svg" alt="" className="brand-mark" />
          <span>UyMahal</span>
        </NavLink>
        <div className="mobile-navbar-actions">
          <NavLink to="/admin/login" className="mobile-admin-button" onClick={closeMenu}>
            <AdminShieldIcon />
            <span>Admin</span>
          </NavLink>
          <button
            ref={toggleButtonRef}
            className="navbar-toggler"
            type="button"
            aria-controls="shopper-sidebar"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen(open => !open)}
          >
            <span className="navbar-toggler-icon" aria-hidden="true" />
          </button>
        </div>
      </header>

      {menuOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={closeMenu}
        />
      )}

      <aside className={`sidebar${menuOpen ? " sidebar-open" : ""}`} id="shopper-sidebar">
        <NavLink to="/" className="logo" onClick={closeMenu}>
          <img src="/uymahal-logo.svg" alt="" className="brand-mark" />
          <span>UyMahal</span>
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation" onClick={closeMenu}>
          <div className="nav-group">
            <span className="nav-caption">SHOP</span>
            <NavLink to="/" end><SidebarIcon name="home" /><span>Home</span></NavLink>
            <NavLink to="/products"><SidebarIcon name="products" /><span>Products</span></NavLink>
          </div>

          <div className="nav-group">
            <span className="nav-caption">COMPARE &amp; TRACK</span>
            <NavLink to="/stores"><SidebarIcon name="stores" /><span>Local stores</span></NavLink>
            <NavLink to="/compare"><SidebarIcon name="compare" /><span>Compare prices</span></NavLink>
            <NavLink to="/history"><SidebarIcon name="history" /><span>Price history</span></NavLink>
          </div>

          <div className="nav-group">
            <span className="nav-caption">YOUR SHOPPING</span>
            <NavLink to="/budget">
              <SidebarIcon name="basket" />
              <span>My basket</span>
              {basketCount > 0 && (
                <span className="nav-badge" aria-label={`${basketCount} basket items`}>
                  {basketCount}
                </span>
              )}
            </NavLink>
            <NavLink to="/submit-price"><SidebarIcon name="addPrice" /><span>Share a price</span></NavLink>
          </div>
        </nav>

        <div className="account-links" onClick={closeMenu}>
          <NavLink to="/admin/login" className="admin-sidebar-link">
            <AdminShieldIcon />
            <span>Admin</span>
          </NavLink>
          {user ? (
            <>
              <NavLink to="/profile">{user.name}</NavLink>
              <button type="button" onClick={onLogout}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register">Create account</NavLink>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

export default SideBar;
