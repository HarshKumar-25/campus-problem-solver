import { useState, useRef, useEffect } from 'react';
import * as Store from '../lib/store';
import { annTypeColors, fmt, timeAgo } from './core';

// ─── AI Chat ──────────────────────────────────────────────────────────────────
export function AIChat({ user, apiKey }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef();

  useEffect(() => {
    const saved = Store.getChatHistory(user.id);
    if (saved.length > 0) setMessages(saved);
    else {
      const welcome = [{ role: 'assistant', content: `👋 Hi **${user.name}**! I'm CampusAI, your intelligent campus assistant.\n\nI can help you with:\n- 🚌 **Bus timings** — ask about any route\n- 🔍 **Lost & Found** — report or find items\n- 📋 **Issue guidance** — help classify your complaint\n- 📚 **Academic queries** — fees, registration, schedules\n- 🏥 **Emergency contacts** — security, medical, anti-ragging\n\nWhat can I help you with today?` }];
      setMessages(welcome);
    }
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input };
    const newMessages = [...messages.filter(m => m.role !== 'system'), userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.slice(-10),
          context: `User: ${user.name}, Role: ${user.role}`,
        }),
      });

      const data = await res.json();
      
      // If the API error is due to missing Key, fallback to our built-in rules Engine!
      if (!res.ok && data.error === 'Server AI Key not configured') {
          const fallbackReply = getFallbackResponse(input);
          const updated = [...newMessages, { role: 'assistant', content: fallbackReply }];
          setMessages(updated);
          Store.saveChatHistory(user.id, updated);
          setLoading(false);
          return;
      }

      const reply = data.reply || 'Sorry, I encountered an internal error.';
      const updated = [...newMessages, { role: 'assistant', content: reply }];
      setMessages(updated);
      Store.saveChatHistory(user.id, updated);
    } catch {
      const updated = [...newMessages, { role: 'assistant', content: '⚠️ Connection error. Make sure your local internet and server are active.' }];
      setMessages(updated);
    }
    setLoading(false);
  };

  const getFallbackResponse = (text) => {
    const t = text.toLowerCase();
    
    // Greeting
    if (t.match(/^(hi|hello|hey|greetings)/)) return "Hello! 👋 I am operating in Local Mode because no OpenRouter Key was found. I can still help you with bus schedules, wifi issues, lost & found, and emergency contacts!";

    // Detailed Bus logic
    if (t.includes('bus') || t.includes('timing') || t.includes('schedule')) {
      if (t.includes('a')) return '🚌 **Route A (City Center) Timings:**\n7:00 AM, 9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM, 9:00 PM';
      if (t.includes('b')) return '🚌 **Route B (North Campus) Timings:**\n7:30 AM, 10:00 AM, 1:00 PM, 4:00 PM, 7:00 PM';
      return '🚌 **Bus Schedules:**\n\n- **Route A (City Center):** 7:00 AM, 9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM, 9:00 PM\n- **Route B (North Campus):** 7:30 AM, 10:00 AM, 1:00 PM, 4:00 PM, 7:00 PM\n- **Route C (South Zone):** 8:00 AM, 11:00 AM, 2:00 PM, 5:00 PM, 8:00 PM\n\n> Go to the "Bus Schedule" tab in the sidebar constraints for live Admin updates!';
    }
    
    if (t.includes('wifi') || t.includes('internet') || t.includes('network')) return '📶 **WiFi Troubleshooter:**\n\n1. Forget the "Campus_Student" network.\n2. Reconnect using your Student ID and Portal Password.\n3. Turn off Private Relay or Custom DNS.\n\n*If the problem persists, please go to Dashboard -> Submit Issue and choose the WIFI category.*';
    if (t.includes('lost') || t.includes('found')) return '🔍 **Lost & Found:**\n\nPlease check the "Lost & Found" portal on your left navigation menu. You can browse recently found items (like IDs, wallets, keys) or report something you just lost to alert the campus.';
    if (t.includes('water') || t.includes('plumb') || t.includes('bathroom') || t.includes('washroom')) return '💧 **Maintenance Issue Detected:**\n\nFor water/bathroom issues, it is quickest to file a direct complaint.\n1. Click **Submit Issue**\n2. Type your block/room number\n3. Select Category: **Bathroom & Plumbing**\n4. Set Priority to **Urgent** if it is flooding.';
    if (t.includes('ragging') || t.includes('harass') || t.includes('safe') || t.includes('emergency')) return '🚨 **URGENT - Anti-Ragging & Safety:**\n\nPlease reach out immediately:\n- **Campus Security:** 9876543211\n- **Anti-Ragging Helpline:** 1800-180-5522\n\nYou can anonymously file an urgent complaint under the Safety category in the Submit tab.';
    
    return `🤔 I'm not entirely sure how to answer "${text}" right now.\n\n*(Note: Your CampusSolve instance is running in Offline Fallback mode because the OPENROUTER_API_KEY is not set in your .env.local file. To get dynamic generative AI responses to complex queries, please configure your key and restart the server!)*`;
  };

  const quickPrompts = ['What are bus timings for Route A?', 'I lost my student ID card', 'WiFi is not working in hostel', 'Report food quality issue', 'Emergency contacts'];

  const renderMessage = (content) => {
    return content.split('\n').map((line, i) => {
      line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      if (line.startsWith('- ')) return <div key={i} style={{ paddingLeft: 12, marginTop: 2 }}>• {<span dangerouslySetInnerHTML={{ __html: line.slice(2) }} />}</div>;
      if (line.match(/^\d+\./)) return <div key={i} style={{ paddingLeft: 12, marginTop: 2 }} dangerouslySetInnerHTML={{ __html: line }} />;
      return <div key={i} style={{ marginTop: line === '' ? 6 : 0 }} dangerouslySetInnerHTML={{ __html: line }} />;
    });
  };

  return (
    <div>
      <div className="topbar">
        <div>
          <h2>🤖 AI Campus Assistant</h2>
          <p>Ask about bus timings, lost & found, campus info, and more</p>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="chat-messages" style={{ padding: '16px 20px', minHeight: 400, maxHeight: 500 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              {m.role !== 'user' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <div style={{ width: 24, height: 24, background: 'var(--primary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>🤖</div>
                  <span style={{ fontSize: 11, color: 'var(--text3)' }}>CampusAI</span>
                </div>
              )}
              <div className={`chat-bubble ${m.role}`} style={{ fontSize: 14, lineHeight: 1.6 }}>
                {renderMessage(m.content)}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', alignItems: 'flex-start' }}>
              <div className="chat-bubble ai"><div className="dot-pulse"><span/><span/><span/></div></div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div style={{ borderTop: '1px solid var(--border)', padding: '10px 16px' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {quickPrompts.map(p => (
              <button key={p} className="chip" style={{ cursor: 'pointer', fontSize: 11 }} onClick={() => setInput(p)}>
                {p}
              </button>
            ))}
          </div>
          <div className="chat-input-bar">
            <input className="input" placeholder="Ask about bus timings, lost items, campus issues..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()} style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={send} disabled={loading || !input.trim()}>
              {loading ? <span className="spinner"></span> : '↗ Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Announcements ────────────────────────────────────────────────────────────
export function Announcements({ user, announcements, onUpdate }) {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', type: 'general', targetRole: 'all' });
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const create = async () => {
    if (!form.title || !form.content) return;
    await Store.createAnnouncement({ ...form, userId: user.id, userName: user.name });
    setForm({ title: '', content: '', type: 'general', targetRole: 'all' });
    setShowCreate(false);
    onUpdate();
  };

  const del = async (id) => { await Store.deleteAnnouncement(id); onUpdate(); };

  const visible = announcements.filter(a => a.targetRole === 'all' || a.targetRole === user.role || isAdmin);

  return (
    <div>
      <div className="topbar">
        <div><h2>📢 Announcements</h2><p>{visible.length} announcement{visible.length !== 1 ? 's' : ''}</p></div>
        {isAdmin && <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>+ New Announcement</button>}
      </div>

      {isAdmin && showCreate && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Create Announcement</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label>Title</label>
              <input className="input" placeholder="Announcement title..." value={form.title} onChange={e => set('title', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Content</label>
              <textarea className="input" placeholder="Write your announcement here..." value={form.content} onChange={e => set('content', e.target.value)} rows={4} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Type</label>
                <select className="input" value={form.type} onChange={e => set('type', e.target.value)}>
                  <option value="general">📢 General</option>
                  <option value="info">ℹ️ Information</option>
                  <option value="warning">⚠️ Warning</option>
                  <option value="urgent">🚨 Urgent</option>
                </select>
              </div>
              <div className="form-group">
                <label>Target Audience</label>
                <select className="input" value={form.targetRole} onChange={e => set('targetRole', e.target.value)}>
                  <option value="all">Everyone</option>
                  <option value="student">Students Only</option>
                  <option value="staff">Staff Only</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={create}>📤 Publish</button>
            </div>
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">📭</div><h3>No announcements yet</h3></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {visible.map(ann => {
            const tc = annTypeColors[ann.type] || annTypeColors.general;
            return (
              <div key={ann.id} style={{ background: tc.bg, border: `1px solid ${tc.border}`, borderRadius: 'var(--radius)', padding: '18px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 18 }}>{tc.icon}</span>
                      <span style={{ fontWeight: 700, fontSize: 15, color: tc.text }}>{ann.title}</span>
                      {ann.targetRole !== 'all' && <span className="badge" style={{ background: 'rgba(0,0,0,0.08)', color: tc.text, fontSize: 10 }}>{ann.targetRole} only</span>}
                    </div>
                    <p style={{ fontSize: 14, lineHeight: 1.6, color: tc.text || '#1f2937', marginBottom: 8, fontWeight: 500 }}>{ann.content}</p>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>By {ann.userName} • {timeAgo(ann.createdAt)}</div>
                  </div>
                  {isAdmin && (
                    <button onClick={() => del(ann.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', padding: '4px 8px', fontSize: 14, borderRadius: 6 }}>✕</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Lost & Found ─────────────────────────────────────────────────────────────
export function LostFound({ user, items, onUpdate }) {
  const [tab, setTab] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', type: 'lost', location: '', contact: '', emoji: '❓' });
  const [selected, setSelected] = useState(null);
  const [image, setImage] = useState(null);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) return alert('Image too large. Max 2MB.');
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const emojis = ['👛', '💼', '📱', '🎒', '🔑', '💻', '📚', '🍶', '🎧', '👓', '⌚', '🏃', '❓', '🪪', '💳'];

  const create = async () => {
    if (!form.title) return;
    await Store.createLostFoundItem({ ...form, userId: user.id, userName: user.name, imageData: image });
    setForm({ title: '', description: '', type: 'lost', location: '', contact: '', emoji: '❓' });
    setImage(null);
    setShowCreate(false); onUpdate();
  };

  const filtered = tab === 'all' ? items : items.filter(i => i.type === tab);

  return (
    <div>
      <div className="topbar">
        <div><h2>🔍 Lost & Found</h2><p>Report or find lost items on campus</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>+ Report Item</button>
      </div>

      {showCreate && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Report Lost/Found Item</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="grid-2">
              <div className="form-group">
                <label>Type</label>
                <select className="input" value={form.type} onChange={e => set('type', e.target.value)}>
                  <option value="lost">😔 Lost Item</option>
                  <option value="found">🙂 Found Item</option>
                </select>
              </div>
              <div className="form-group">
                <label>Item Emoji</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {emojis.map(e => <span key={e} onClick={() => set('emoji', e)} style={{ fontSize: 20, cursor: 'pointer', padding: '4px', borderRadius: 6, background: form.emoji === e ? 'var(--primary-light)' : 'var(--bg)', border: `1.5px solid ${form.emoji === e ? 'var(--primary)' : 'transparent'}` }}>{e}</span>)}
                </div>
              </div>
            </div>
            <div className="form-group">
              <label>Item Name *</label>
              <input className="input" placeholder="e.g. Blue wallet, iPhone 13, Black backpack" value={form.title} onChange={e => set('title', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea className="input" placeholder="Any identifiable features, color, brand, etc." value={form.description} onChange={e => set('description', e.target.value)} rows={2} />
            </div>
            <div className="form-group">
              <label>Image (Optional)</label>
              <input type="file" accept="image/*" onChange={handleImage} className="input" />
              {image && <img src={image} alt="Preview" style={{ marginTop: 8, maxHeight: 100, borderRadius: 8 }} />}
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Location</label>
                <input className="input" placeholder="e.g. Library, Cafeteria, Block A" value={form.location} onChange={e => set('location', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Contact (phone/email)</label>
                <input className="input" placeholder="Your phone or email" value={form.contact} onChange={e => set('contact', e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={create}>📤 Post Report</button>
            </div>
          </div>
        </div>
      )}

      <div className="tabs" style={{ marginBottom: 20 }}>
        {[['all', '📋 All Items'], ['lost', '😔 Lost'], ['found', '🙂 Found']].map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">🔍</div><h3>No items reported</h3><p>Be the first to report a lost or found item</p></div>
      ) : (
        <div className="lf-grid">
          {filtered.map(item => (
            <div key={item.id} className="lf-card" onClick={() => setSelected(item)}>
              <div className="lf-card-img" style={{ background: item.type === 'lost' ? '#fef2f2' : '#f0fdf4' }}>{item.emoji}</div>
              <div className="lf-card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span className="badge" style={{ background: item.type === 'lost' ? '#fef2f2' : '#f0fdf4', color: item.type === 'lost' ? '#dc2626' : '#16a34a', padding: '2px 7px', fontSize: 10 }}>{item.type === 'lost' ? 'LOST' : 'FOUND'}</span>
                  {item.imageData && <span>📸</span>}
                </div>
                <h4>{item.title}</h4>
                <p style={{ marginTop: 2 }}>📍 {item.location || 'Unknown'}</p>
                <p style={{ marginTop: 2 }}>👤 {item.userName}</p>
                <p style={{ marginTop: 2 }}>{timeAgo(item.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>{selected.emoji} {selected.title}</h3>
              <button className="close-btn" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="modal-body">
              <span className="badge" style={{ background: selected.type === 'lost' ? '#fef2f2' : '#f0fdf4', color: selected.type === 'lost' ? '#dc2626' : '#16a34a' }}>{selected.type.toUpperCase()}</span>
              {selected.imageData && (
                <div style={{ margin: '16px 0', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <img src={selected.imageData} alt="Lost item" style={{ width: '100%', height: 'auto', maxHeight: 300, objectFit: 'contain' }} />
                </div>
              )}
              {selected.description && <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 8, fontSize: 14 }}>{selected.description}</div>}
              {[['📍 Location', selected.location], ['👤 Reported by', selected.userName], ['📞 Contact', selected.contact], ['🕐 Posted', fmt(selected.createdAt)]].map(([label, val]) => val ? (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text3)' }}>{label}</span>
                  <span style={{ fontWeight: 600 }}>{val}</span>
                </div>
              ) : null)}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Bus Schedule ─────────────────────────────────────────────────────────────
export function BusSchedule({ user }) {
  const [buses, setBuses] = useState([]);
  const [selected, setSelected] = useState(0);
  const [newTime, setNewTime] = useState('');
  const now = new Date();
  const isAdmin = user?.role === 'admin' || user?.role === 'staff';

  const fetchBuses = () => Store.getBuses().then(setBuses);
  useEffect(() => { fetchBuses(); }, []);

  const route = buses[selected];

  const getStatus = (timeStr) => {
    const [time, period] = timeStr.split(' ');
    const [h, m] = time.split(':').map(Number);
    const hours = period === 'PM' && h !== 12 ? h + 12 : (period === 'AM' && h === 12 ? 0 : h);
    const busMin = hours * 60 + m;
    const nowMin = now.getHours() * 60 + now.getMinutes();
    if (busMin < nowMin - 10) return { label: 'Departed', color: '#94a3b8', bg: '#f8fafc' };
    if (busMin <= nowMin + 15) return { label: 'Arriving Soon', color: '#10b981', bg: '#f0fdf4' };
    return { label: 'Scheduled', color: '#3b82f6', bg: '#eff6ff' };
  };

  const addTime = async () => {
    if (!newTime || !route) return;
    const timings = [...route.timings, newTime].sort();
    await Store.updateBusTiming(route.id, timings);
    setNewTime('');
    fetchBuses();
  };

  const removeTime = async (t) => {
    if (!route) return;
    const timings = route.timings.filter(x => x !== t);
    await Store.updateBusTiming(route.id, timings);
    fetchBuses();
  };

  if (!buses.length) return <div className="card"><span className="spinner" /> Loading buses...</div>;

  return (
    <div>
      <div className="topbar">
        <div><h2>🚌 Campus Bus Schedule</h2><p>Real-time route information and timings for Hostel ↔ Campus</p></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
        {buses.map((r, i) => (
          <div key={i} onClick={() => setSelected(i)} style={{ background: selected === i ? 'var(--primary)' : 'var(--surface)', border: `1.5px solid ${selected === i ? 'var(--primary)' : 'var(--border)'}`, borderRadius: 'var(--radius)', padding: 14, cursor: 'pointer', transition: 'all 0.15s' }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>🚌</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: selected === i ? '#fff' : 'var(--text)' }}>{r.route}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{route.route}</h3>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>🚗 Bus: {route.busId} • 👤 Driver: {route.driver}</div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Bus Path</div>
            {route.route.split(' to ').map((stop, i, arr) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < arr.length - 1 ? '1px dashed var(--border)' : 'none' }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: i === 0 ? '#10b981' : i === arr.length - 1 ? '#ef4444' : 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{i + 1}</div>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{stop}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Today's Schedule</div>
          
          {isAdmin && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <input className="input" placeholder="e.g. 10:30 AM" value={newTime} onChange={e => setNewTime(e.target.value)} style={{ padding: '6px 10px' }} />
              <button className="btn btn-primary btn-sm" onClick={addTime}>Add Time</button>
            </div>
          )}

          <table className="bus-table">
            <thead>
              <tr><th>Departure</th><th>Status</th>{isAdmin && <th>Action</th>}</tr>
            </thead>
            <tbody>
              {route.timings.map((t, i) => {
                const s = getStatus(t);
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{t}</td>
                    <td><span className="badge" style={{ background: s.bg, color: s.color }}>{s.label}</span></td>
                    {isAdmin && <td><button className="btn btn-sm btn-secondary" onClick={() => removeTime(t)}>Rm</button></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Admin Portal ─────────────────────────────────────────────────────────────
export function AdminPortal({ user, issues }) {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Store.getUsers().then(users => {
      setAdmins(users.filter(u => u.role === 'admin' || u.role === 'staff'));
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="card"><span className="spinner" /> Loading portal...</div>;

  return (
    <div>
      <div className="topbar">
        <div><h2>👔 Category Admins Portal</h2><p>Overview of all administrative staff and resolution metrics</p></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {admins.map(admin => {
          const resCount = issues.filter(i => 
             i.status === 'resolved' && 
             Array.isArray(i.timeline) && 
             i.timeline.some(t => t.status === 'resolved' && t.by === admin.name)
          ).length;

          const isLive = true;

          return (
            <div key={admin.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="avatar avatar-md" style={{ background: admin.avatarColor || 'var(--primary)', borderRadius: '12px' }}>{admin.avatar}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{admin.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)' }}>{admin.department}</div>
                </div>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: isLive ? '#10b981' : '#ccc', title: isLive ? 'Live' : 'Offline' }} />
              </div>
              <div style={{ padding: '10px', background: 'var(--bg)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--text2)', fontWeight: 600 }}>Problems Resolved</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#10b981' }}>{resCount}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>📧 {admin.email}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
