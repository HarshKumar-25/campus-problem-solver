import { useState, useEffect, useRef, useCallback } from 'react';
import * as Store from '../lib/store';

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const timeAgo = (d) => {
  const diff = Date.now() - new Date(d);
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff/60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff/3600000)}h ago`;
  return `${Math.floor(diff/86400000)}d ago`;
};
const catInfo = (id) => Store.CATEGORIES.find(c => c.id === id) || Store.CATEGORIES.at(-1);
const statusColors = { submitted: 'badge-submitted', inprogress: 'badge-inprogress', resolved: 'badge-resolved', rejected: 'badge-rejected' };
const priorityColors = { urgent: 'badge-urgent', high: 'badge-high', medium: 'badge-medium', low: 'badge-low' };
const annTypeColors = { info: { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8', icon: 'ℹ️' }, warning: { bg: '#fffbeb', border: '#fde68a', text: '#b45309', icon: '⚠️' }, urgent: { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', icon: '🚨' }, general: { bg: '#f0fdf4', border: '#bbf7d0', text: '#15803d', icon: '📢' } };

// ─── Auth Page ───────────────────────────────────────────────────────────────
function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', rollNo: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    setError(''); setLoading(true);
    try {
      if (mode === 'login') {
        const r = await Store.login(form);
        if (r.error) setError(r.error); else onLogin(r.user);
      } else {
        if (!form.name || !form.email || !form.password) { setError('All fields required'); setLoading(false); return; }
        const r = await Store.register(form);
        if (r.error) setError(r.error); else onLogin(r.user);
      }
    } catch (e) {
      setError('An error occurred. Make sure the server API is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 56, height: 56, background: 'var(--primary)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto 12px' }}>🎓</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Campus Problem Solver</h1>
          <p style={{ color: 'var(--text2)', fontSize: 13 }}>AI-powered campus issue management</p>
        </div>

        <div className="tabs" style={{ marginBottom: 24 }}>
          <button className={`tab ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Sign In</button>
          <button className={`tab ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>Register</button>
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {mode === 'register' && (
            <div className="form-group">
              <label>Full Name</label>
              <input className="input" placeholder="Your full name" value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
          )}
          <div className="form-group">
            <label>Email Address</label>
            <input className="input" type="email" placeholder="your@email.com" value={form.email} onChange={e => set('email', e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e => set('password', e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
          </div>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label>Role</label>
                <select className="input" value={form.role} onChange={e => set('role', e.target.value)}>
                  <option value="student">Student</option>
                  <option value="staff">Staff / Faculty</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              {form.role === 'student' && (
                <div className="form-group">
                  <label>Roll Number</label>
                  <input className="input" placeholder="e.g. 2021CS001" value={form.rollNo} onChange={e => set('rollNo', e.target.value)} />
                </div>
              )}
            </>
          )}
          <button className="btn btn-primary btn-lg w-full" onClick={submit} disabled={loading} style={{ justifyContent: 'center', marginTop: 4 }}>
            {loading ? <><span className="spinner"></span> Please wait...</> : mode === 'login' ? '🔐 Sign In' : '🚀 Create Account'}
          </button>
        </div>

        <div style={{ marginTop: 20, padding: '14px', background: 'var(--bg)', borderRadius: 8, fontSize: 12, color: 'var(--text2)' }}>
          <strong>Demo credentials:</strong><br />
          Admin: admin@campus.edu / admin123
        </div>
      </div>
    </div>
  );
}

// ─── Settings Modal ──────────────────────────────────────────────────────────
function SettingsModal({ onClose, apiKey, setApiKey }) {
  const [val, setVal] = useState(apiKey || '');
  const save = () => { setApiKey(val); localStorage.setItem('cps_api_key', val); onClose(); };
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>⚙️ Settings</h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>OpenRouter API Key</label>
            <input className="input" type="password" placeholder="sk-or-v1-..." value={val} onChange={e => setVal(e.target.value)} />
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>Get your free key at <a href="https://openrouter.ai" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>openrouter.ai</a>. Uses free Llama 3.1 8B model.</span>
          </div>
          <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 12, fontSize: 12 }}>
            <strong>What the API key enables:</strong><br />
            • AI complaint classification with confidence scores<br />
            • Smart AI chatbot for campus queries<br />
            • Auto-routing to correct department
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>💾 Save Key</button>
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────
function Sidebar({ user, activeTab, setActiveTab, onLogout, onSettings, issues }) {
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const myIssues = issues.filter(i => i.userId === user.id);
  const pendingCount = isAdmin ? issues.filter(i => i.status === 'submitted').length : myIssues.filter(i => i.status !== 'resolved').length;

  const studentNav = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'submit', icon: '➕', label: 'Submit Issue' },
    { id: 'myissues', icon: '📋', label: 'My Issues', badge: myIssues.filter(i=>i.status!=='resolved').length || null },
    { id: 'chat', icon: '🤖', label: 'AI Assistant' },
    { id: 'announcements', icon: '📢', label: 'Announcements' },
    { id: 'lostfound', icon: '🔍', label: 'Lost & Found' },
    { id: 'bus', icon: '🚌', label: 'Bus Schedule' },
    { id: 'analytics', icon: '📊', label: 'Analytics' },
    { id: 'profile', icon: '👤', label: 'My Profile' },
  ];
  const adminNav = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'allissues', icon: '📋', label: 'All Issues', badge: pendingCount || null },
    { id: 'adminportal', icon: '👔', label: 'Category Admins' },
    { id: 'analytics', icon: '📊', label: 'Analytics' },
    { id: 'announcements', icon: '📢', label: 'Announcements' },
    { id: 'bus', icon: '🚌', label: 'Bus Schedule' },
    { id: 'chat', icon: '🤖', label: 'AI Assistant' },
    { id: 'profile', icon: '👤', label: 'My Profile' },
  ];

  const navItems = isAdmin ? adminNav : studentNav;

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">🎓</div>
        <div>
          <h1>CampusSolve</h1>
          <span>AI Problem Resolver</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Navigation</div>
          {navItems.map(item => (
            <div key={item.id} className={`nav-item ${activeTab === item.id ? 'active' : ''}`} onClick={() => setActiveTab(item.id)}>
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
            </div>
          ))}
        </div>
        <div className="nav-section">
          <div className="nav-section-title">Account</div>
          <div className="nav-item" onClick={onLogout}>
            <span className="nav-icon">🚪</span>
            <span>Logout</span>
          </div>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="avatar" style={{ background: user.avatarColor || 'var(--primary)' }}>{user.avatar}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'capitalize' }}>{user.role}{user.rollNo ? ` • ${user.rollNo}` : ''}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ user, issues, announcements, setActiveTab }) {
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const myIssues = isAdmin ? issues : issues.filter(i => i.userId === user.id);
  const submitted = myIssues.filter(i => i.status === 'submitted').length;
  const inprogress = myIssues.filter(i => i.status === 'inprogress').length;
  const resolved = myIssues.filter(i => i.status === 'resolved').length;
  const urgent = myIssues.filter(i => i.priority === 'urgent').length;
  const recent = myIssues.slice(0, 5);
  const visibleAnns = announcements.filter(a => a.targetRole === 'all' || a.targetRole === user.role).slice(0, 3);

  return (
    <div>
      <div className="topbar">
        <div>
          <h2>👋 Welcome back, {user.name.split(' ')[0]}!</h2>
          <p>Here's what's happening on campus today</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveTab('submit')}>➕ Report Issue</button>
      </div>

      {visibleAnns.length > 0 && visibleAnns.map(ann => {
        const tc = annTypeColors[ann.type] || annTypeColors.general;
        return (
          <div key={ann.id} style={{ background: tc.bg, border: `1px solid ${tc.border}`, borderRadius: 'var(--radius)', padding: '14px 18px', marginBottom: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 18 }}>{tc.icon}</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: tc.text }}>{ann.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>{ann.content}</div>
            </div>
          </div>
        );
      })}

      <div className="stats-grid">
        {[
          { label: isAdmin ? 'Total Issues' : 'My Issues', value: myIssues.length, icon: '📋', color: '#1a56db' },
          { label: 'Submitted', value: submitted, icon: '🔵', color: '#6366f1' },
          { label: 'In Progress', value: inprogress, icon: '🟡', color: '#f59e0b' },
          { label: 'Resolved', value: resolved, icon: '✅', color: '#10b981' },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-sub">{s.icon}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Recent Issues</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab(isAdmin ? 'allissues' : 'myissues')}>View All</button>
          </div>
          {recent.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📭</div><h3>No issues yet</h3><p>Submit your first complaint</p></div>
          ) : (
            <div className="issues-grid">
              {recent.map(issue => {
                const cat = catInfo(issue.category);
                return (
                  <div key={issue.id} className="issue-card" onClick={() => setActiveTab(isAdmin ? 'allissues' : 'myissues')}>
                    <div className="issue-icon" style={{ background: cat.bg, color: cat.color }}>{cat.icon}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 6 }}>{issue.id} • {timeAgo(issue.createdAt)}</div>
                      <div className="flex gap-2">
                        <span className={`badge ${statusColors[issue.status]}`}>{issue.status}</span>
                        <span className={`badge ${priorityColors[issue.priority]}`}>{issue.priority}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Issues by Category</h3>
          <div className="card">
            {Store.CATEGORIES.slice(0, 8).map(cat => {
              const count = myIssues.filter(i => i.category === cat.id).length;
              const pct = myIssues.length ? Math.round((count / myIssues.length) * 100) : 0;
              return (
                <div key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <span style={{ fontSize: 16, width: 22 }}>{cat.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ fontWeight: 500 }}>{cat.label}</span>
                      <span style={{ color: 'var(--text3)' }}>{count}</span>
                    </div>
                    <div style={{ height: 4, background: 'var(--bg)', borderRadius: 2 }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: cat.color, borderRadius: 2 }}></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export { AuthPage, Dashboard, Sidebar, SettingsModal, catInfo, statusColors, priorityColors, annTypeColors, fmt, fmtTime, timeAgo };
