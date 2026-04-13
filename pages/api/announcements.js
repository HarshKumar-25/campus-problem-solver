import { openDb, initializeDb } from '../../lib/db';

export default async function handler(req, res) {
  try {
    const db = await initializeDb();
    if (req.method === 'GET') {
      const anns = await db.all('SELECT * FROM announcements ORDER BY createdAt DESC');
      return res.status(200).json(anns);
    } else if (req.method === 'POST') {
      const { title, content, type, userId, userName, targetRole } = req.body;
      const id = 'ANN-' + Date.now();
      await db.run(
        'INSERT INTO announcements (id, title, content, type, userId, userName, targetRole, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, title, content, type || 'general', userId, userName, targetRole || 'all', new Date().toISOString()]
      );
      return res.status(201).json({ success: true });
    } else if (req.method === 'DELETE') {
      const { id } = req.body;
      await db.run('DELETE FROM announcements WHERE id = ?', [id]);
      return res.status(200).json({ success: true });
    } else {
      res.status(405).end();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
