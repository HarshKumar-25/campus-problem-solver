import { openDb, initializeDb } from '../../lib/db';

// config
export const config = { api: { bodyParser: { sizeLimit: '10mb' } } };

export default async function handler(req, res) {
  try {
    const db = await initializeDb();
    if (req.method === 'GET') {
      const lf = await db.all('SELECT * FROM lost_found ORDER BY createdAt DESC');
      return res.status(200).json(lf);
    } else if (req.method === 'POST') {
      const { title, description, type, location, contact, userId, userName, emoji, imageData } = req.body;
      const id = 'LF-' + Date.now();
      await db.run(
        'INSERT INTO lost_found (id, title, description, type, location, contact, userId, userName, emoji, imageData, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, title, description, type, location, contact, userId, userName, emoji, imageData, new Date().toISOString()]
      );
      return res.status(201).json({ success: true });
    } else {
      res.status(405).end();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
