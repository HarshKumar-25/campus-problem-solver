import { openDb, initializeDb } from '../../lib/db';

export default async function handler(req, res) {
  try {
    const db = await initializeDb();

    if (req.method === 'GET') {
      const users = await db.all('SELECT * FROM users');
      return res.status(200).json(users);
    } 
    else if (req.method === 'POST') {
      const { action, email, password, name, role, rollNo, department } = req.body;
      
      if (action === 'login') {
        const user = await db.get('SELECT * FROM users WHERE email = ? AND password = ?', [email, password]);
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });
        return res.status(200).json({ user });
      } 
      else if (action === 'register') {
        const existing = await db.get('SELECT * FROM users WHERE email = ?', [email]);
        if (existing) return res.status(400).json({ error: 'Email already registered' });
        
        const id = 'u_' + Date.now();
        const avatar = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        const avatarColor = ['#1a56db','#7c3aed','#db2777','#059669','#d97706'][Math.floor(Math.random()*5)];
        
        await db.run(
          'INSERT INTO users (id, name, email, password, role, rollNo, department, avatar, avatarColor, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [id, name, email, password, role || 'student', rollNo || '', department || '', avatar, avatarColor, new Date().toISOString()]
        );
        
        const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
        return res.status(201).json({ user });
      } 
      else {
        return res.status(400).json({ error: 'Invalid action' });
      }
    } 
    else {
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
