import { useState } from 'react';
import { HexagonMark, MenuIcon, MoonIcon, RefreshIcon, SunIcon, XIcon } from './Icons.jsx';

export function Navbar({
  activePage,
  onNavigate,
  apiStatus,
  onCheckApi,
  user,
  onOpenAuth,
  onLogout,
  theme,
  onToggleTheme,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'coordination', label: 'Coordination' },
    { id: 'reactions', label: 'Reactions Lab' },
    { id: 'mechanism', label: 'Reaction Mechanism' },
    { id: 'orbitals', label: 'Orbitals Lab' },
    { id: 'projects', label: 'Projects' },
    { id: 'docs', label: 'Docs' },
    { id: 'about', label: 'About' },
  ];

  const handleSelect = (id) => {
    onNavigate(id);
    setMenuOpen(false);
  };

  const statusLabel =
    apiStatus.state === 'online'
      ? apiStatus.rdkitInstalled
        ? 'API + RDKit'
        : 'API Online'
      : apiStatus.state === 'checking'
        ? 'Checking…'
        : 'API Offline';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a
          href="#workspace"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('workspace');
          }}
        >
          <HexagonMark className="brand-mark" size={23} />
          <span className="brand-name">ChemStudio</span>
          <span className="brand-version">v0.3</span>
        </a>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activePage === item.id ? 'active' : ''}`}
              aria-current={activePage === item.id ? 'page' : undefined}
              onClick={() => handleSelect(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="navbar-actions">
          <button
            type="button"
            className={`status-chip status-${apiStatus.state}`}
            onClick={onCheckApi}
            title="Check FastAPI + RDKit backend status"
          >
            <span className="status-dot" aria-hidden="true" />
            <span>{statusLabel}</span>
            <RefreshIcon size={12} />
          </button>

          <button
            type="button"
            className="btn btn-icon theme-toggle"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to night mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to night mode'}
          >
            {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>

          {user ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onLogout}
              title={`Signed in as ${user.email} — click to sign out`}
            >
              Sign out
            </button>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAuth}>
              Sign in
            </button>
          )}

          <button
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <XIcon size={18} /> : <MenuIcon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
