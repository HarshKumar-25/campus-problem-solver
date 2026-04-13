import { useState, useEffect } from 'react';
import * as Store from '../lib/store';
import { catInfo, statusColors, priorityColors, fmt, timeAgo } from './core';

// ─── Mini Bar Chart (pure CSS) ────────────────────────────────────────────────
function BarChart({ data, maxVal, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 80 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 600 }}>{d.value}</div>
          <div style={{ width: '100%', background: 'var(--bg)', borderRadius: '4px 4px 0 0', overflow: 'hidden', height: 60, display: 'flex', alignItems: 'flex-end' }}>
            <div style={{ width: '100%', background: color || 'var(--primary)', height: `${maxVal ? (d.value / maxVal) * 100 : 0}%`, borderRadius: '4px 4px 0 0', transition: 'height 0.6s ease', minHeight: d.value > 0 ? 4 : 0 }}></div>
          </div>
          <div style={{ fontSize: 10, color: 'var(--text3)', textAlign: 'center', lineHeight: 1.2 }}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Donut Chart (SVG) ────────────────────────────────────────────────────────
function DonutChart({ segments, size = 120 }) {
  const r = 40, cx = size / 2, cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border)" strokeWidth="18" />
      {segments.filter(s => s.value > 0).map((seg, i) => {
        const pct = seg.value / total;
        const dash = pct * circumference;
        const gap = circumference - dash;
        const el = (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={seg.color} strokeWidth="18"
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-offset * circumference}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: 'stroke-dasharray 0.6s ease' }}
          />
        );
        offset += pct;
        return el;
      })}
      <text x={cx} y={cy - 4} textAnchor="middle" style={{ fontSize: 18, fontWeight: 700, fill: 'var(--text)' }}>{total}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" style={{ fontSize: 9, fill: 'var(--text3)' }}>TOTAL</text>
    </svg>
  );
}

// ─── Analytics Page ───────────────────────────────────────────────────────────
export function Analytics({ user, issues }) {
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const data = isAdmin ? issues : issues.filter(i => i.userId === user.id);

  const byStatus = {
    submitted: data.filter(i => i.status === 'submitted').length,
    inprogress: data.filter(i => i.status === 'inprogress').length,
    resolved: data.filter(i => i.status === 'resolved').length,
    rejected: data.filter(i => i.status === 'rejected').length,
  };

  const byPriority = {
    urgent: data.filter(i => i.priority === 'urgent').length,
    high: data.filter(i => i.priority === 'high').length,
    medium: data.filter(i => i.priority === 'medium').length,
    low: data.filter(i => i.priority === 'low').length,
  };

  const byCat = Store.CATEGORIES.map(c => ({
    ...c,
    count: data.filter(i => i.category === c.id).length,
  })).sort((a, b) => b.count - a.count);

  const maxCat = Math.max(...byCat.map(c => c.count), 1);

  // Last 7 days
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const value = data.filter(issue => {
      const id = new Date(issue.createdAt);
      return id.toDateString() === d.toDateString();
    }).length;
    return { label, value };
  });
  const maxDay = Math.max(...last7.map(d => d.value), 1);

  // Avg resolution time
  const resolved = data.filter(i => i.status === 'resolved');
  const avgResolution = resolved.length
    ? Math.round(resolved.reduce((sum, i) => {
        const diff = new Date(i.updatedAt) - new Date(i.createdAt);
        return sum + diff / (1000 * 60 * 60);
      }, 0) / resolved.length)
    : 0;

  // Satisfaction
  const withFeedback = data.filter(i => i.feedback?.rating);
  const avgRating = withFeedback.length
    ? (withFeedback.reduce((s, i) => s + i.feedback.rating, 0) / withFeedback.length).toFixed(1)
    : 'N/A';

  const statusSegments = [
    { value: byStatus.submitted, color: '#6366f1' },
    { value: byStatus.inprogress, color: '#f59e0b' },
    { value: byStatus.resolved, color: '#10b981' },
    { value: byStatus.rejected, color: '#ef4444' },
  ];

  return (
    <div>
      <div className="topbar">
        <div><h2>📊 Analytics</h2><p>{isAdmin ? 'Campus-wide' : 'Your'} issue statistics and insights</p></div>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total Issues', value: data.length, icon: '📋', color: '#1a56db', sub: 'all time' },
          { label: 'Resolution Rate', value: data.length ? `${Math.round((byStatus.resolved / data.length) * 100)}%` : '0%', icon: '✅', color: '#10b981', sub: `${byStatus.resolved} resolved` },
          { label: 'Avg Resolution', value: avgResolution ? `${avgResolution}h` : 'N/A', icon: '⏱️', color: '#f59e0b', sub: 'hours to resolve' },
          { label: 'Satisfaction', value: avgRating !== 'N/A' ? `${avgRating}★` : 'N/A', icon: '⭐', color: '#f59e0b', sub: `${withFeedback.length} ratings` },
        ].map(k => (
          <div className="stat-card" key={k.label}>
            <div className="stat-label">{k.label}</div>
            <div className="stat-value" style={{ color: k.color, fontSize: 26 }}>{k.value}</div>
            <div className="stat-sub">{k.icon} {k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Issues over last 7 days */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>📅 Issues — Last 7 Days</h3>
          <BarChart data={last7} maxVal={maxDay} color="#1a56db" />
        </div>

        {/* Status distribution */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>🔄 Status Distribution</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <DonutChart segments={statusSegments} size={130} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'Submitted', val: byStatus.submitted, color: '#6366f1' },
                { label: 'In Progress', val: byStatus.inprogress, color: '#f59e0b' },
                { label: 'Resolved', val: byStatus.resolved, color: '#10b981' },
                { label: 'Rejected', val: byStatus.rejected, color: '#ef4444' },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color, flexShrink: 0 }}></div>
                  <span style={{ fontSize: 12, flex: 1, color: 'var(--text2)' }}>{s.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{s.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Priority breakdown */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>⚡ Priority Breakdown</h3>
          {[
            { label: 'Urgent', val: byPriority.urgent, color: '#ef4444', bg: '#fef2f2' },
            { label: 'High', val: byPriority.high, color: '#f97316', bg: '#fff7ed' },
            { label: 'Medium', val: byPriority.medium, color: '#3b82f6', bg: '#eff6ff' },
            { label: 'Low', val: byPriority.low, color: '#10b981', bg: '#f0fdf4' },
          ].map(p => (
            <div key={p.label} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ background: p.bg, color: p.color, fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20, minWidth: 60, textAlign: 'center' }}>{p.label}</span>
              <div style={{ flex: 1, height: 8, background: 'var(--bg)', borderRadius: 4 }}>
                <div style={{ height: '100%', width: `${data.length ? (p.val / data.length) * 100 : 0}%`, background: p.color, borderRadius: 4, transition: 'width 0.6s ease' }}></div>
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, minWidth: 24, textAlign: 'right' }}>{p.val}</span>
            </div>
          ))}
        </div>

        {/* Top departments */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>🏢 Issues by Department</h3>
          {Object.entries(Store.DEPARTMENTS).map(([dept, info]) => {
            const count = data.filter(i => i.department === dept).length;
            if (!count) return null;
            return (
              <div key={dept} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{ fontSize: 12, flex: 1, color: 'var(--text2)', fontWeight: 500 }}>{dept}</span>
                <div style={{ width: 80, height: 6, background: 'var(--bg)', borderRadius: 3 }}>
                  <div style={{ height: '100%', width: `${(count / data.length) * 100}%`, background: 'var(--primary)', borderRadius: 3 }}></div>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, minWidth: 20, textAlign: 'right' }}>{count}</span>
              </div>
            );
          }).filter(Boolean)}
        </div>
      </div>

      {/* Category table */}
      <div className="card">
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>📋 Full Category Breakdown</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Category', 'Department', 'Total', 'Open', 'Resolved', 'Rate'].map(h => (
                <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {byCat.filter(c => c.count > 0).map(c => {
              const open = data.filter(i => i.category === c.id && i.status !== 'resolved').length;
              const res = data.filter(i => i.category === c.id && i.status === 'resolved').length;
              const rate = c.count ? Math.round((res / c.count) * 100) : 0;
              return (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 10px' }}><span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span>{c.icon}</span><span style={{ fontWeight: 500 }}>{c.label}</span></span></td>
                  <td style={{ padding: '10px 10px', color: 'var(--text2)' }}>{c.dept}</td>
                  <td style={{ padding: '10px 10px', fontWeight: 700 }}>{c.count}</td>
                  <td style={{ padding: '10px 10px' }}><span style={{ color: open > 0 ? '#f59e0b' : 'var(--text3)' }}>{open}</span></td>
                  <td style={{ padding: '10px 10px' }}><span style={{ color: '#10b981', fontWeight: 600 }}>{res}</span></td>
                  <td style={{ padding: '10px 10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 40, height: 5, background: 'var(--bg)', borderRadius: 3 }}><div style={{ height: '100%', width: `${rate}%`, background: rate > 75 ? '#10b981' : rate > 40 ? '#f59e0b' : '#ef4444', borderRadius: 3 }}></div></div>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{rate}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {byCat.every(c => c.count === 0) && <div className="empty-state" style={{ padding: '24px' }}><p>No data yet — submit some issues to see analytics</p></div>}
      </div>
    </div>
  );
}

// ─── Notifications Panel ──────────────────────────────────────────────────────
function generateNotifs(user, issues, announcements) {
  // Legacy function kept as fallback, we'll fetch from API directly inside the hook and panel
  return [];
}

export function NotificationsPanel({ user, onClose }) {
  const [notifs, setNotifs] = useState([]);
  
  const load = async () => setNotifs(await Store.getNotifications(user.id));
  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    await Store.markNotificationRead(id);
    load();
  };

  const markAll = async () => {
    await Promise.all(notifs.filter(n => !n.read).map(n => Store.markNotificationRead(n.id)));
    load();
  };
  
  const unread = notifs.filter(n => !n.read).length;

  return (
    <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 360, background: 'var(--surface)', boxShadow: '-8px 0 32px rgba(0,0,0,0.12)', zIndex: 200, display: 'flex', flexDirection: 'column', borderLeft: '1px solid var(--border)' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>🔔 Notifications</h3>
          {unread > 0 && <span style={{ fontSize: 12, color: 'var(--text3)' }}>{unread} unread</span>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {unread > 0 && <button className="btn btn-secondary btn-sm" onClick={markAll}>Mark all read</button>}
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {notifs.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">🔔</div><h3>No notifications</h3><p>You're all caught up!</p></div>
        ) : notifs.map(n => {
          const isRead = !!n.read;
          return (
            <div key={n.id} onClick={() => markRead(n.id)} style={{ display: 'flex', gap: 12, padding: '12px 20px', cursor: 'pointer', borderBottom: '1px solid var(--border)', background: isRead ? 'transparent' : 'rgba(26,86,219,0.03)', transition: 'background 0.15s' }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>🔔</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: isRead ? 500 : 700, lineHeight: 1.3 }}>{n.message}</span>
                  {!isRead && <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: 4 }}></div>}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{timeAgo(n.createdAt)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function useUnreadCount(user) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!user) return;
    Store.getNotifications(user.id).then(notifs => {
      setCount(notifs.filter(n => !n.read).length);
    }).catch(() => setCount(0));
  }, [user]);
  return count;
}

// ─── Profile Page ─────────────────────────────────────────────────────────────
export function Profile({ user, issues, onUserUpdate }) {
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || '', hostelRoom: user.hostelRoom || '', course: user.course || '', year: user.year || '' });
  const [saved, setSaved] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = () => {
    const users = Store.getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...form };
      Store.saveUsers(users);
      Store.setCurrentUser(users[idx]);
      onUserUpdate(users[idx]);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const myIssues = issues.filter(i => i.userId === user.id);
  const resolved = myIssues.filter(i => i.status === 'resolved').length;
  const withFeedback = myIssues.filter(i => i.feedback?.rating);
  const avgRating = withFeedback.length ? (withFeedback.reduce((s, i) => s + i.feedback.rating, 0) / withFeedback.length).toFixed(1) : null;

  return (
    <div>
      <div className="topbar"><div><h2>👤 My Profile</h2><p>Manage your account details</p></div></div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <div className="avatar avatar-lg" style={{ background: user.avatarColor || 'var(--primary)', borderRadius: 14, width: 60, height: 60, fontSize: 22 }}>{user.avatar}</div>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>{user.name}</h3>
              <div style={{ fontSize: 13, color: 'var(--text2)', textTransform: 'capitalize', marginTop: 2 }}>{user.role}{user.rollNo ? ` • ${user.rollNo}` : ''}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>Member since {fmt(user.createdAt)}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 24 }}>
            {[
              { label: 'Issues Filed', value: myIssues.length, color: '#1a56db' },
              { label: 'Resolved', value: resolved, color: '#10b981' },
              { label: 'Avg Rating', value: avgRating ? `${avgRating}★` : 'N/A', color: '#f59e0b' },
            ].map(s => (
              <div key={s.label} style={{ background: 'var(--bg)', borderRadius: 10, padding: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h4 style={{ fontSize: 14, fontWeight: 700 }}>Edit Profile</h4>
            {[
              { label: 'Full Name', key: 'name', placeholder: 'Your name' },
              { label: 'Email', key: 'email', placeholder: 'email@example.com', type: 'email' },
              { label: 'Phone Number', key: 'phone', placeholder: '9876543210' },
            ].map(f => (
              <div className="form-group" key={f.key}>
                <label>{f.label}</label>
                <input className="input" type={f.type || 'text'} placeholder={f.placeholder} value={form[f.key]} onChange={e => set(f.key, e.target.value)} />
              </div>
            ))}
            {user.role === 'student' && (
              <div className="grid-2">
                <div className="form-group">
                  <label>Hostel Room</label>
                  <input className="input" placeholder="e.g. A-204" value={form.hostelRoom} onChange={e => set('hostelRoom', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Course / Branch</label>
                  <input className="input" placeholder="e.g. B.Tech CSE" value={form.course} onChange={e => set('course', e.target.value)} />
                </div>
              </div>
            )}
            <button className="btn btn-primary" onClick={save} style={{ justifyContent: 'center' }}>
              {saved ? '✅ Saved!' : '💾 Save Changes'}
            </button>
          </div>
        </div>

        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>🎯 Issue Activity</h4>
            {myIssues.length === 0 ? <div style={{ color: 'var(--text3)', fontSize: 13 }}>No issues submitted yet.</div> : myIssues.slice(0, 5).map(issue => {
              const cat = catInfo(issue.category);
              return (
                <div key={issue.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 18 }}>{cat.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      <span className={`badge ${statusColors[issue.status]}`} style={{ fontSize: 10, padding: '1px 7px' }}>{issue.status}</span>
                      <span style={{ fontSize: 11, color: 'var(--text3)' }}>{timeAgo(issue.createdAt)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card">
            <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>🏢 Useful Contacts</h4>
            {Object.entries(Store.DEPARTMENTS).slice(0, 5).map(([dept, info]) => (
              <div key={dept} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <div style={{ fontWeight: 600 }}>{dept}</div>
                <div style={{ color: 'var(--text2)', marginTop: 2 }}>
                  {info.head} • <span style={{ color: 'var(--primary)' }}>{info.phone}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
