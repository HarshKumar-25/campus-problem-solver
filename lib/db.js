import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

// Define the path to the database file
const dbPath = path.join(process.cwd(), 'campus_solver.db');

export async function openDb() {
  return open({
    filename: dbPath,
    driver: sqlite3.Database
  });
}

// Ensure tables are created
export async function initializeDb() {
  const db = await openDb();

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      rollNo TEXT,
      department TEXT,
      avatar TEXT,
      avatarColor TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS issues (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      priority TEXT NOT NULL,
      userId TEXT NOT NULL,
      userName TEXT NOT NULL,
      department TEXT NOT NULL,
      status TEXT NOT NULL,
      imageData TEXT,
      adminResponse TEXT,
      feedbackRating INTEGER,
      feedbackComment TEXT,
      aiConfidence REAL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS timeline (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      issueId TEXT NOT NULL,
      status TEXT NOT NULL,
      message TEXT NOT NULL,
      byUser TEXT NOT NULL,
      time TEXT NOT NULL,
      FOREIGN KEY(issueId) REFERENCES issues(id)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      userId TEXT NOT NULL,
      userName TEXT NOT NULL,
      targetRole TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lost_found (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL,
      location TEXT,
      contact TEXT,
      userId TEXT NOT NULL,
      userName TEXT NOT NULL,
      emoji TEXT NOT NULL,
      imageData TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS buses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      route TEXT NOT NULL,
      timings TEXT NOT NULL, 
      driver TEXT,
      busId TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL,
      message TEXT NOT NULL,
      read INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL
    );
  `);

  // Seed Admin if not exists
  const existingAdmin = await db.get('SELECT * FROM users WHERE role = ?', ['admin']);
  if (!existingAdmin) {
    const adminId = 'u_admin_' + Date.now();
    await db.run(
      'INSERT INTO users (id, name, email, password, role, rollNo, department, avatar, avatarColor, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [adminId, 'Admin', 'admin@campus.edu', 'admin123', 'admin', '', 'Administration', 'AD', '#1a56db', new Date().toISOString()]
    );
  }

  // Handle migration for lost_found imageData if needed
  try {
    await db.run('ALTER TABLE lost_found ADD COLUMN imageData TEXT');
  } catch (e) {
    // Column already exists, ignore
  }

  // Seed sample buses if empty
  const busesCount = await db.get('SELECT count(*) as count FROM buses');
  if (busesCount.count === 0) {
    await db.run('INSERT INTO buses (route, timings, driver, busId) VALUES (?, ?, ?, ?)', ['Hostel to Campus', JSON.stringify(['8:00 AM', '9:00 AM', '1:00 PM']), 'Ramesh', 'KA-01-1234']);
    await db.run('INSERT INTO buses (route, timings, driver, busId) VALUES (?, ?, ?, ?)', ['Campus to Hostel', JSON.stringify(['1:15 PM', '5:00 PM', '8:00 PM']), 'Suresh', 'KA-01-5678']);
  }

  return db;
}
