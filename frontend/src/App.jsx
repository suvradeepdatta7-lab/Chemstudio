import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal.jsx';
import { Navbar } from './components/Navbar.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { CoordinationLabPage } from './pages/CoordinationLabPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DocsPage } from './pages/DocsPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { OrbitalsLabPage } from './pages/OrbitalsLabPage.jsx';
import { ReactionsLabPage } from './pages/ReactionsLabPage.jsx';
import { ReactionMechanismPage } from './pages/ReactionMechanismPage.jsx';
import { checkHealth, getMe, getStoredToken, logoutUser } from './services/api.js';

export default function App() {
  const [activePage, setActivePage] = useState('workspace');
  const [analysis, setAnalysis] = useState(null);
  const [autoAnalyze, setAutoAnalyze] = useState(false);
  const [notice, setNotice] = useState('Initializing Ketcher chemical editor…');
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingLoadItem, setPendingLoadItem] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('chemstudio_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('chemstudio_theme', theme);
    } catch {
      // Ignore storage restrictions.
    }
  }, [theme]);

  const [apiStatus, setApiStatus] = useState({
    state: 'checking',
    version: null,
    rdkitInstalled: false,
    rdkitVersion: null,
  });

  const refreshHealth = useCallback(async () => {
    setApiStatus((prev) => ({ ...prev, state: 'checking' }));
    try {
      const data = await checkHealth();
      setApiStatus({
        state: 'online',
        version: data.version || '0.3.0',
        rdkitInstalled: Boolean(data.rdkit_installed),
        rdkitVersion: data.rdkit_version || null,
      });
    } catch {
      setApiStatus({
        state: 'offline',
        version: null,
        rdkitInstalled: false,
        rdkitVersion: null,
      });
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    if (getStoredToken()) {
      getMe()
        .then((u) => setUser(u))
        .catch(() => {
          logoutUser();
          setUser(null);
        });
    }
  }, [refreshHealth]);

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setNotice('Signed out.');
  };

  return (
    <div className="app-shell">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        apiStatus={apiStatus}
        onCheckApi={refreshHealth}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <main className="main-content">
        <div
          className={activePage === 'workspace' ? 'workspace-slot-active' : 'workspace-slot-hidden'}
          aria-hidden={activePage !== 'workspace'}
        >
          <HomePage
            apiStatus={apiStatus}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            analysis={analysis}
            setAnalysis={setAnalysis}
            notice={notice}
            setNotice={setNotice}
            autoAnalyze={autoAnalyze}
            setAutoAnalyze={setAutoAnalyze}
            pendingLoadItem={pendingLoadItem}
            onPendingItemLoaded={() => setPendingLoadItem(null)}
          />
        </div>

        {activePage === 'projects' && (
          <DashboardPage
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onLoadSavedItem={(item) => {
              setPendingLoadItem(item);
              setActivePage('workspace');
            }}
          />
        )}

        {activePage === 'coordination' && (
          <CoordinationLabPage
            onLoadComplexInEditor={(res) => {
              setPendingLoadItem({
                title: `${res.formula} (${res.magnetism})`,
                item_type: 'structure',
                structure_data: res.molblock_2d,
              });
              setActivePage('workspace');
            }}
          />
        )}
        {activePage === 'reactions' && (
          <ReactionsLabPage
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenKetcherReaction={() => {
              setPendingLoadItem({
                title: 'New reaction scheme',
                item_type: 'reaction',
                structure_data: '',
              });
              setActivePage('workspace');
            }}
          />
        )}
        {activePage === 'mechanism' && <ReactionMechanismPage />}
        {activePage === 'orbitals' && <OrbitalsLabPage />}
        {activePage === 'docs' && <DocsPage apiStatus={apiStatus} />}
        {activePage === 'about' && <AboutPage onOpenWorkspace={() => setActivePage('workspace')} />}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(u) => {
          setUser(u);
          setNotice(`Signed in as ${u.full_name}.`);
        }}
      />
    </div>
  );
}
