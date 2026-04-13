// lib/store.js - Async API client wrapper

export const CATEGORIES = [
  { id: 'bathroom', label: 'Bathroom & Hygiene', icon: '🚽', dept: 'Maintenance', color: '#3b82f6', bg: '#eff6ff' },
  { id: 'antiragging', label: 'Anti-Ragging & Safety', icon: '🛡️', dept: 'Security & Admin', color: '#ef4444', bg: '#fef2f2' },
  { id: 'mess', label: 'Mess & Food Quality', icon: '🍽️', dept: 'Hostel Management', color: '#f59e0b', bg: '#fffbeb' },
  { id: 'academic', label: 'Academic Issues', icon: '📚', dept: 'Academic Office', color: '#8b5cf6', bg: '#f5f3ff' },
  { id: 'infrastructure', label: 'Infrastructure/Maintenance', icon: '🔧', dept: 'Maintenance', color: '#10b981', bg: '#f0fdf4' },
  { id: 'transport', label: 'Transport & Bus', icon: '🚌', dept: 'Transport Office', color: '#06b6d4', bg: '#ecfeff' },
  { id: 'hostel', label: 'Hostel Issues', icon: '🏠', dept: 'Hostel Management', color: '#f97316', bg: '#fff7ed' },
  { id: 'wifi', label: 'WiFi & Internet', icon: '📶', dept: 'IT Support', color: '#6366f1', bg: '#eef2ff' },
  { id: 'library', label: 'Library', icon: '📖', dept: 'Library', color: '#84cc16', bg: '#f7fee7' },
  { id: 'other', label: 'Other', icon: '❓', dept: 'Administration', color: '#94a3b8', bg: '#f8fafc' },
];

export const DEPARTMENTS = {
  'Maintenance': { head: 'Mr. Sharma', email: 'maintenance@campus.edu', phone: '9876543210' },
  'Security & Admin': { head: 'Mr. Kumar', email: 'security@campus.edu', phone: '9876543211' },
  'Hostel Management': { head: 'Dr. Patel', email: 'hostel@campus.edu', phone: '9876543212' },
  'Academic Office': { head: 'Prof. Singh', email: 'academic@campus.edu', phone: '9876543213' },
  'Transport Office': { head: 'Mr. Verma', email: 'transport@campus.edu', phone: '9876543214' },
  'IT Support': { head: 'Mr. Rao', email: 'it@campus.edu', phone: '9876543215' },
  'Library': { head: 'Ms. Gupta', email: 'library@campus.edu', phone: '9876543216' },
  'Administration': { head: 'Mr. Joshi', email: 'admin@campus.edu', phone: '9876543217' },
};

function safeGet(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

function safeSet(key, value) {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// Users - keep current user in localStorage for instant auth
export async function getUsers() {
  const r = await fetch('/api/users');
  return await r.json(); 
}

export function getCurrentUser() { return safeGet('cps_current_user', null); }
export function setCurrentUser(u) { safeSet('cps_current_user', u); }
export function logout() { localStorage.removeItem('cps_current_user'); }

export async function register(data) {
  const r = await fetch('/api/users', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'register', ...data })
  });
  const res = await r.json();
  if (res.user) setCurrentUser(res.user);
  return res;
}

export async function login(data) {
  const r = await fetch('/api/users', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', ...data })
  });
  const res = await r.json();
  if (res.user) setCurrentUser(res.user);
  return res;
}

export async function seedAdmin() { /* Handled by db.js init */ }
export async function seedSampleData() { /* Handled by db.js init */ }

// Issues
export async function getIssues() {
  const r = await fetch('/api/issues');
  return await r.json();
}

export async function createIssue(data) {
  const cat = CATEGORIES.find(c => c.id === data.category);
  const r = await fetch('/api/issues', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, department: cat?.dept, confidence: data.aiResult?.confidence || 0.9 })
  });
  return await r.json();
}

export async function updateIssue(id, updates) {
  await fetch('/api/issues', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, type: 'updateStatus', ...updates })
  });
  return true;
}

export async function addFeedback(id, data) {
  await fetch('/api/issues', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, type: 'feedback', ...data })
  });
  return true;
}

// Announcements
export async function getAnnouncements() {
  const r = await fetch('/api/announcements');
  return await r.json();
}
export async function createAnnouncement(data) {
  await fetch('/api/announcements', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
export async function deleteAnnouncement(id) {
  await fetch('/api/announcements', {
    method: 'DELETE', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
}

// Lost & Found
export async function getLostFound() {
  const r = await fetch('/api/lostfound');
  return await r.json();
}
export async function createLostFoundItem(data) {
  await fetch('/api/lostfound', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

// Bus Schedules
export async function getBuses() {
  const r = await fetch('/api/buses');
  return await r.json();
}
export async function updateBusTiming(id, timings) {
  await fetch('/api/buses', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, timings })
  });
}

// Notifications
export async function getNotifications(userId) {
  const r = await fetch(`/api/notifications?userId=${userId}`);
  return await r.json();
}
export async function markNotificationRead(id) {
  await fetch('/api/notifications', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
}

// Chat history - client side only is fine
export function getChatHistory(userId) { return safeGet(`cps_chat_${userId}`, []); }
export function saveChatHistory(userId, history) { safeSet(`cps_chat_${userId}`, history); }
