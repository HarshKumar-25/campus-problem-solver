import { useState, useRef } from 'react';
import * as Store from '../lib/store';
import { catInfo, statusColors, priorityColors, fmt, fmtTime, timeAgo } from './core';

// ─── Submit Issue ─────────────────────────────────────────────────────────────
export function SubmitIssue({ user, onSubmit }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ title: '', description: '', category: '', priority: 'normal' });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setImage(reader.result); setImagePreview(reader.result); };
    reader.readAsDataURL(file);
  };

  const classify = async () => {
    if (!form.title && !form.description && !image) { setError('Please provide a title, description, or upload an image'); return; }
    setError(''); setLoading(true);
    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: `${form.title}. ${form.description}`, imageData: image }),
      });
      const data = await res.json();
      if (data.category) {
        setAiResult(data);
        set('category', data.category);
        set('priority', data.priority || 'normal');

        // Auto-fill title/description from AI vision if left blank
        if (data.generatedTitle && !form.title) set('title', data.generatedTitle);
        if (data.generatedDescription && !form.description) set('description', data.generatedDescription);
      }
    } catch (err) {
      console.error('Classification error:', err);
      setError('Failed to classify. Please try again.');
    }
    setLoading(false);
    setStep(2);
  };

  const submitIssue = async () => {
    if (!form.category) { setError('Please select a category'); return; }
    setLoading(true);
    try {
      const issue = await Store.createIssue({ ...form, userId: user.id, userName: user.name, imageData: image, aiResult });
      setLoading(false);
      setSubmitted(issue);
      setStep(3);
      if (onSubmit) onSubmit(issue);
    } catch (err) {
      console.error('Submit error:', err);
      setError('Failed to submit issue. Please try again.');
      setLoading(false);
    }
  };

  if (step === 3 && submitted) return (
    <div style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: '40px 0' }}>
      <div style={{ fontSize: 64, marginBottom: 16 }}>✅</div>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Issue Submitted!</h2>
      <p style={{ color: 'var(--text2)', marginBottom: 24 }}>Your complaint has been registered and routed to <strong>{submitted.department}</strong></p>
      <div className="card" style={{ textAlign: 'left', marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[['Tracking ID', submitted.id], ['Category', catInfo(submitted.category)?.label || submitted.category], ['Priority', submitted.priority.toUpperCase()], ['Department', submitted.department], ['Status', 'Submitted']].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{k}</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{v}</div>
            </div>
          ))}
        </div>
        {aiResult && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: '#eff6ff', borderRadius: 8, fontSize: 12, borderLeft: '3px solid var(--primary)' }}>
            🤖 AI classified with <strong>{Math.round((aiResult.confidence || 0.9) * 100)}% confidence</strong>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        <button className="btn btn-secondary" onClick={() => { setStep(1); setForm({ title: '', description: '', category: '', priority: 'normal' }); setSubmitted(null); setAiResult(null); setImage(null); setImagePreview(null); setError(''); }}>Submit Another</button>
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div className="topbar">
        <div><h2>➕ Report an Issue</h2><p>Describe your problem — AI will auto-classify it</p></div>
      </div>

      <div style={{ display: 'flex', gap: 0, marginBottom: 28 }}>
        {['Describe', 'Review & Confirm', 'Done'].map((s, i) => (
          <div key={s} style={{ flex: 1, textAlign: 'center', position: 'relative' }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', margin: '0 auto 6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, background: step > i + 1 ? 'var(--success)' : step === i + 1 ? 'var(--primary)' : 'var(--border)', color: step >= i + 1 ? '#fff' : 'var(--text3)' }}>{step > i + 1 ? '✓' : i + 1}</div>
            <div style={{ fontSize: 12, color: step === i + 1 ? 'var(--primary)' : 'var(--text3)', fontWeight: step === i + 1 ? 600 : 400 }}>{s}</div>
            {i < 2 && <div style={{ position: 'absolute', top: 14, left: '50%', right: '-50%', height: 2, background: step > i + 1 ? 'var(--success)' : 'var(--border)', zIndex: -1 }}></div>}
          </div>
        ))}
      </div>

      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>{error}</div>}

      {step === 1 && (
        <div className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label>Issue Title {image ? '(Optional if using AI)' : '*'}</label>
              <input className="input" placeholder="Brief title. Or leave completely blank if uploading an image!" value={form.title} onChange={e => set('title', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Detailed Description {image ? '(Optional if using AI)' : '*'}</label>
              <textarea className="input" placeholder="Describe the issue... Or leave blank to let AI vision generate this!" value={form.description} onChange={e => set('description', e.target.value)} rows={5} />
            </div>
            <div className="form-group">
              <label>Attach Image (Optional)</label>
              <div style={{ border: '2px dashed var(--border)', borderRadius: 8, padding: '20px', textAlign: 'center', cursor: 'pointer', background: 'var(--bg)' }} onClick={() => fileRef.current.click()}>
                {imagePreview ? <img src={imagePreview} alt="preview" style={{ maxHeight: 150, borderRadius: 6, marginBottom: 8 }} /> : <div style={{ color: 'var(--text3)', fontSize: 14 }}>📷 Click to upload image</div>}
              </div>
              <input type="file" accept="image/*" style={{ display: 'none' }} ref={fileRef} onChange={handleImage} />
            </div>
            <button className="btn btn-primary btn-lg" onClick={classify} disabled={loading} style={{ justifyContent: 'center' }}>
              {loading ? <><span className="spinner"></span> AI Classifying...</> : '🤖 Classify with AI →'}
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card">
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {aiResult && (
              <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, padding: "12px 14px" }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--primary)", marginBottom: 6 }}>🤖 AI Classification Result</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, fontSize: 13 }}>
                  <div><div style={{ color: "var(--text3)", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Category</div><div style={{ fontWeight: 600, marginTop: 2 }}>{catInfo(aiResult.category)?.label || aiResult.category}</div></div>
                  <div><div style={{ color: "var(--text3)", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Confidence</div><div style={{ fontWeight: 600, marginTop: 2 }}>{Math.round((aiResult.confidence || 0.9) * 100)}%</div></div>
                  <div><div style={{ color: "var(--text3)", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Department</div><div style={{ fontWeight: 600, marginTop: 2 }}>{aiResult.department || catInfo(aiResult.category)?.dept || 'General'}</div></div>
                </div>
              </div>
            )}

            <div className="form-group">
              <label>Issue Title (AI Extracted / Edit if needed)</label>
              <input className="input" value={form.title} onChange={(e) => set("title", e.target.value)} required />
            </div>

            <div className="form-group">
              <label>Description (AI Extracted)</label>
              <textarea className="input" value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} required />
            </div>

            <div className="form-group">
              <label>Category {aiResult ? "(AI suggested — edit if needed)" : "*"}</label>
              <select className="input" value={form.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">Select category...</option>
                {Store.CATEGORIES && Store.CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.icon} {c.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Priority</label>
              <select className="input" value={form.priority} onChange={(e) => set("priority", e.target.value)}>
                <option value="urgent">🔴 Urgent (Safety/Emergency)</option>
                <option value="medium">🟡 Medium (Inconvenient)</option>
                <option value="normal">🟢 Normal (General Issue)</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={submitIssue} disabled={loading}>📤 Submit Issue</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Issue Detail Modal ───────────────────────────────────────────────────────
export function IssueDetailModal({ issue, user, onClose, onUpdate }) {
  const [status, setStatus] = useState(issue?.status || 'submitted');
  const [response, setResponse] = useState(issue?.adminResponse || '');
  const [rating, setRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState('');
  const [saving, setSaving] = useState(false);
  const isAdmin = user?.role === 'admin' || user?.role === 'staff';
  const cat = catInfo(issue?.category);

  if (!issue) return null;

  const updateStatus = async () => {
    setSaving(true);
    try {
      await Store.updateIssue(issue.id, { status, adminResponse: response, updatedBy: user.name, timelineMessage: `Status changed to ${status} by ${user.name}` });
      const issues = await Store.getIssues();
      const updated = issues.find(i => i.id === issue.id);
      setSaving(false);
      if (onUpdate) onUpdate(updated);
    } catch (err) {
      console.error('Update error:', err);
      setSaving(false);
    }
  };

  const submitFeedback = async () => {
    if (!rating) return;
    try {
      await Store.addFeedback(issue.id, { rating, comment: feedbackText, userId: user.id });
      const issues = await Store.getIssues();
      if (onUpdate) onUpdate(issues.find(i => i.id === issue.id));
      onClose();
    } catch (err) {
      console.error('Feedback error:', err);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 4 }}>{issue.id}</div>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>{issue.title}</h3>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className={`badge ${statusColors[issue.status]}`}>{issue.status}</span>
            <span className={`badge ${priorityColors[issue.priority]}`}>{issue.priority}</span>
            <span className="badge" style={{ background: cat?.bg || '#e5e7eb', color: cat?.color || '#374151' }}>{cat?.icon || '📋'} {cat?.label || issue.category}</span>
            <span className="badge" style={{ background: 'var(--bg)', color: 'var(--text2)' }}>🏢 {issue.department}</span>
          </div>

          <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 14, fontSize: 14, lineHeight: 1.6 }}>
            {issue.description}
          </div>

          {issue.imageData && <img src={issue.imageData} alt="Attached" style={{ borderRadius: 8, width: '100%', maxHeight: 200, objectFit: 'cover' }} />}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12 }}>
            <div><span style={{ color: 'var(--text3)' }}>Submitted by:</span> <strong>{issue.userName}</strong></div>
            <div><span style={{ color: 'var(--text3)' }}>Created:</span> <strong>{fmt(issue.createdAt)}</strong></div>
            <div><span style={{ color: 'var(--text3)' }}>Last updated:</span> <strong>{timeAgo(issue.updatedAt)}</strong></div>
            {issue.aiClassification && <div><span style={{ color: 'var(--text3)' }}>AI confidence:</span> <strong>{Math.round((issue.aiClassification.confidence || 0.9) * 100)}%</strong></div>}
          </div>

          {issue.timeline && issue.timeline.length > 0 && (
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>📋 Status Timeline</div>
              <div className="timeline">
                {issue.timeline.map((t, i) => (
                  <div className="timeline-item" key={i}>
                    <div className="timeline-dot" style={{ background: t.status === 'resolved' ? '#10b981' : t.status === 'inprogress' ? '#f59e0b' : 'var(--primary)', color: '#fff', fontSize: 9 }}>✓</div>
                    <div className="timeline-content">
                      <h4>{t.message}</h4>
                      <p>{fmtTime(t.time)} • {t.by}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {issue.adminResponse && (
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--primary)', marginBottom: 6 }}>💬 Admin Response</div>
              <div style={{ fontSize: 14 }}>{issue.adminResponse}</div>
            </div>
          )}

          {isAdmin && (
            <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>🔧 Admin Actions</div>
              <div className="form-group">
                <label>Update Status</label>
                <select className="input" value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="submitted">Submitted</option>
                  <option value="inprogress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="form-group">
                <label>Response / Resolution Comment</label>
                <textarea className="input" placeholder="Add a note or resolution detail..." value={response} onChange={e => setResponse(e.target.value)} rows={3} />
              </div>
              <button className="btn btn-primary" onClick={updateStatus} disabled={saving} style={{ justifyContent: 'center' }}>
                {saving ? <><span className="spinner"></span> Saving...</> : '💾 Update Issue'}
              </button>
            </div>
          )}

          {!isAdmin && issue.status === 'resolved' && !issue.feedback && (
            <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>⭐ Rate the Resolution</div>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text2)', marginBottom: 8 }}>How satisfied are you with the resolution?</div>
              <div className="star-rating" style={{ marginBottom: 12 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <span key={n} className="star" style={{ cursor: 'pointer', fontSize: 24, color: n <= rating ? '#f59e0b' : 'var(--border)' }} onClick={() => setRating(n)}>★</span>
                ))}
              </div>
              <textarea className="input" placeholder="Share your experience (optional)..." value={feedbackText} onChange={e => setFeedbackText(e.target.value)} rows={2} style={{ marginBottom: 10 }} />
              <button className="btn btn-primary" onClick={submitFeedback} disabled={!rating}>Submit Feedback</button>
            </div>
          )}

          {issue.feedback && (
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#92400e', marginBottom: 6 }}>⭐ Student Feedback</div>
              <div style={{ fontSize: 20, letterSpacing: 2 }}>{Array(issue.feedback.rating).fill('★').join('')}<span style={{ color: 'var(--border)' }}>{Array(5 - issue.feedback.rating).fill('★').join('')}</span></div>
              {issue.feedback.comment && <div style={{ fontSize: 13, marginTop: 6, color: 'var(--text2)' }}>{issue.feedback.comment}</div>}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// ─── Issue List ───────────────────────────────────────────────────────────────
export function IssueList({ issues, user, title, onUpdate }) {
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const filtered = (issues || []).filter(i => {
    const matchStatus = filter === 'all' || i.status === filter;
    const matchCat = catFilter === 'all' || i.category === catFilter;
    const matchSearch = !search || i.title.toLowerCase().includes(search.toLowerCase()) || i.id.toLowerCase().includes(search.toLowerCase()) || i.description?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchCat && matchSearch;
  });

  return (
    <div>
      <div className="topbar">
        <div><h2>{title}</h2><p>{filtered.length} issue{filtered.length !== 1 ? 's' : ''} found</p></div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="🔍 Search by title, ID..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input" style={{ width: 'auto', minWidth: 140 }} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All Status</option>
          <option value="submitted">Submitted</option>
          <option value="inprogress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select className="input" style={{ width: 'auto', minWidth: 160 }} value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="all">All Categories</option>
          {Store.CATEGORIES && Store.CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">📭</div><h3>No issues found</h3><p>Try adjusting your filters</p></div>
      ) : (
        <div className="issues-grid">
          {filtered.map(issue => {
            const cat = catInfo(issue.category);
            return (
              <div key={issue.id} className="issue-card" onClick={() => setSelected(issue)}>
                <div className="issue-icon" style={{ background: cat?.bg || '#e5e7eb', color: cat?.color || '#374151' }}>{cat?.icon || '📋'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</div>
                    <span style={{ fontSize: 11, color: 'var(--text3)', whiteSpace: 'nowrap' }}>{timeAgo(issue.createdAt)}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 8 }}>{issue.id} • {issue.userName} • {issue.department}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className={`badge ${statusColors[issue.status]}`}>{issue.status}</span>
                    <span className={`badge ${priorityColors[issue.priority]}`}>{issue.priority}</span>
                    {issue.feedback && <span className="badge" style={{ background: '#fffbeb', color: '#92400e' }}>⭐ {issue.feedback.rating}/5</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selected && (
        <IssueDetailModal
          issue={selected}
          user={user}
          onClose={() => setSelected(null)}
          onUpdate={(updated) => {
            if (updated) setSelected(updated);
            if (onUpdate) onUpdate();
          }}
        />
      )}
    </div>
  );
}