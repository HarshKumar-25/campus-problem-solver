import { useState, useEffect, useCallback, useRef } from 'react';
import * as Store from '../lib/store';
import { AuthPage, Dashboard, Sidebar, SettingsModal } from '../components/core';
import { SubmitIssue, IssueList } from '../components/issues';
import { AIChat, Announcements, LostFound, BusSchedule, AdminPortal } from '../components/features';
import { Analytics, NotificationsPanel, Profile, useUnreadCount } from '../components/analytics';

function Toast({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, []);
  return (
    <div className="toast">
      <span style={{ fontSize: 18 }}>{msg.icon || '✅'}</span>
      <span>{msg.text}</span>
    </div>
  );
}

function Spotlight({ issues, announcements, lostFound, onClose, setTab, user }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef();
  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = q.length < 2 ? [] : [
    ...issues.filter(i => (user.role === 'admin' || i.userId === user.id) && (i.title.toLowerCase().includes(q.toLowerCase()) || i.id.toLowerCase().includes(q.toLowerCase()))).slice(0, 4).map(i => ({ icon: Store.CATEGORIES.find(c => c.id === i.category)?.icon || '📋', label: i.title, sub: `${i.id} • ${i.status}`, action: () => { setTab(user.role === 'admin' ? 'allissues' : 'myissues'); onClose(); } })),
    ...announcements.filter(a => a.title.toLowerCase().includes(q.toLowerCase())).slice(0, 2).map(a => ({ icon: '📢', label: a.title, sub: 'Announcement', action: () => { setTab('announcements'); onClose(); } })),
    ...lostFound.filter(l => l.title.toLowerCase().includes(q.toLowerCase())).slice(0, 2).map(l => ({ icon: l.emoji, label: l.title, sub: `Lost & Found • ${l.type}`, action: () => { setTab('lostfound'); onClose(); } })),
  ];

  const navItems = [
    { icon: '🏠', label: 'Dashboard', tab: 'dashboard' },
    { icon: '➕', label: 'Submit Issue', tab: 'submit' },
    { icon: '🤖', label: 'AI Chat', tab: 'chat' },
    { icon: '🚌', label: 'Bus Schedule', tab: 'bus' },
    { icon: '🔍', label: 'Lost & Found', tab: 'lostfound' },
    { icon: '📊', label: 'Analytics', tab: 'analytics' },
    { icon: '👤', label: 'My Profile', tab: 'profile' },
  ].filter(n => !q || n.label.toLowerCase().includes(q.toLowerCase())).slice(0, 5);

  const all = q.length >= 2 ? results : navItems.map(n => ({ icon: n.icon, label: n.label, sub: 'Navigate to page', action: () => { setTab(n.tab); onClose(); } }));

  const handleKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, all.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
    if (e.key === 'Enter' && all[sel]) all[sel].action();
    if (e.key === 'Escape') onClose();
  };

  return (
    <div className="spotlight-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="spotlight-box">
        <div className="spotlight-input">
          <span style={{ fontSize: 16 }}>🔍</span>
          <input ref={inputRef} placeholder="Search issues, announcements, pages…" value={q} onChange={e => { setQ(e.target.value); setSel(0); }} onKeyDown={handleKey} />
          <span style={{ fontSize: 11, color: 'var(--text3)', background: 'var(--bg)', padding: '2px 6px', borderRadius: 4, flexShrink: 0 }}>ESC</span>
        </div>
        <div className="spotlight-results">
          {all.length === 0 && q.length >= 2 && <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>No results for "{q}"</div>}
          {all.map((r, i) => (
            <div key={i} className={`spotlight-item ${i === sel ? 'selected' : ''}`} onClick={r.action} onMouseEnter={() => setSel(i)}>
              <span style={{ fontSize: 18, width: 28, textAlign: 'center', flexShrink: 0 }}>{r.icon}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{r.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 1 }}>{r.sub}</div>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text3)', flexShrink: 0 }}>↵</span>
            </div>
          ))}
        </div>
        {q.length === 0 && <div style={{ padding: '10px 18px', fontSize: 11, color: 'var(--text3)', borderTop: '1px solid var(--border)' }}>Quick nav — type to search issues, announcements, lost & found</div>}
      </div>
    </div>
  );
}

function HeaderBar({ user, unreadCount, onNotifications, onSearch, onMenuToggle, currentTab, onProfile }) {
  const titles = { dashboard: '🏠 Dashboard', submit: '➕ Report Issue', myissues: '📋 My Issues', allissues: '📊 All Issues', chat: '🤖 AI Assistant', announcements: '📢 Announcements', lostfound: '🔍 Lost & Found', bus: '🚌 Bus Schedule', analytics: '📊 Analytics', profile: '👤 Profile' };
  return (
    <div className="header-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button className="menu-toggle" onClick={onMenuToggle}>☰</button>
        <span style={{ fontSize: 15, fontWeight: 700 }}>{titles[currentTab] || 'CampusSolve'}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div className="header-search" onClick={onSearch} style={{ cursor: 'pointer' }}>
          <span style={{ fontSize: 13 }}>🔍</span>
          <input placeholder="Search… (Ctrl+K)" readOnly style={{ cursor: 'pointer' }} />
        </div>
        <button className="icon-btn" onClick={onNotifications} title="Notifications">
          🔔
          {unreadCount > 0 && <span className="badge-dot"></span>}
        </button>
        <div onClick={onProfile} style={{ width: 32, height: 32, borderRadius: 8, background: user.avatarColor || 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', cursor: 'pointer', flexShrink: 0, title: 'Profile' }}>
          {user.avatar}
        </div>
      </div>
    </div>
  );
}

// Update Sidebar to accept isOpen prop for mobile
// We patch the sidebar styles here at app level
function SidebarWrapper({ children, isOpen }) {
  return (
    <>
      <style>{`.sidebar { transform: ${isOpen ? 'translateX(0)' : ''} !important; } @media(max-width:640px){.sidebar{transform:${isOpen ? 'translateX(0)' : 'translateX(-100%)'}}}`}</style>
      {children}
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('dashboard');
  const [issues, setIssues] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [lostFound, setLostFound] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showSpotlight, setShowSpotlight] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (text, icon = '✅') => setToast({ text, icon });

  useEffect(() => {
    Store.seedSampleData();
    const u = Store.getCurrentUser();
    if (u) setUser(u);
    const key = localStorage.getItem('cps_api_key') || '';
    setApiKey(key);
    setHydrated(true);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setShowSpotlight(true); }
      if (e.key === 'Escape') { setShowSpotlight(false); setShowNotifs(false); setSidebarOpen(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const refresh = useCallback(async () => {
    setIssues(await Store.getIssues());
    setAnnouncements(await Store.getAnnouncements());
    setLostFound(await Store.getLostFound());
  }, []);

  useEffect(() => { if (user) refresh(); }, [user, refresh]);

  const handleLogin = (u) => { Store.setCurrentUser(u); setUser(u); refresh(); };
  const handleLogout = () => { Store.logout(); setUser(null); setTab('dashboard'); };
  const handleTabChange = (t) => { setTab(t); setSidebarOpen(false); };

  const unreadCount = useUnreadCount(user);

  if (!hydrated) return null;
  if (!user) return <AuthPage onLogin={handleLogin} />;

  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const myIssues = isAdmin ? issues : issues.filter(i => i.userId === user.id);

  const renderTab = () => {
    switch (tab) {
      case 'dashboard':
        return <Dashboard user={user} issues={issues} announcements={announcements} setActiveTab={handleTabChange} />;
      case 'submit':
        return <SubmitIssue user={user} onSubmit={(issue) => { refresh(); showToast(`Issue ${issue.id} submitted!`); handleTabChange(isAdmin ? 'allissues' : 'myissues'); }} />;
      case 'myissues':
        return <IssueList issues={myIssues} user={user} title="My Issues" onUpdate={refresh} />;
      case 'allissues':
        return <IssueList issues={issues} user={user} title="All Issues" onUpdate={() => { refresh(); showToast('Issue updated!'); }} />;
      case 'chat':
        return <AIChat user={user} />;
      case 'announcements':
        return <Announcements user={user} announcements={announcements} onUpdate={() => { refresh(); showToast('Announcement published!', '📢'); }} />;
      case 'lostfound':
        return <LostFound user={user} items={lostFound} onUpdate={() => { refresh(); showToast('Item posted!', '🔍'); }} />;
      case 'bus':
        return <BusSchedule user={user} />;
      case 'adminportal':
        return <AdminPortal user={user} issues={issues} />;
      case 'analytics':
        return <Analytics user={user} issues={issues} />;
      case 'profile':
        return <Profile user={user} issues={issues} onUserUpdate={(u) => { setUser(u); showToast('Profile updated!'); }} />;
      default:
        return <Dashboard user={user} issues={issues} announcements={announcements} setActiveTab={handleTabChange} />;
    }
  };

  return (
    <SidebarWrapper isOpen={sidebarOpen}>
      <div className="page-layout">
        {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

        <Sidebar
          user={user}
          activeTab={tab}
          setActiveTab={handleTabChange}
          onLogout={handleLogout}
          onSettings={() => setShowSettings(true)}
          issues={issues}
        />

        <main className="main-content">
          <HeaderBar
            user={user}
            unreadCount={unreadCount}
            onNotifications={() => setShowNotifs(v => !v)}
            onSearch={() => setShowSpotlight(true)}
            onMenuToggle={() => setSidebarOpen(v => !v)}
            currentTab={tab}
            onProfile={() => handleTabChange('profile')}
          />
          <div className="page-enter" key={tab}>
            {renderTab()}
          </div>
        </main>

        {showSettings && (
          <SettingsModal onClose={() => setShowSettings(false)} />
        )}
        {showNotifs && (
          <NotificationsPanel user={user} onClose={() => setShowNotifs(false)} />
        )}
        {showSpotlight && (
          <Spotlight issues={issues} announcements={announcements} lostFound={lostFound} onClose={() => setShowSpotlight(false)} setTab={handleTabChange} user={user} />
        )}
        {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
      </div>
    </SidebarWrapper>
  );
}
