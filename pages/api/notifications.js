import { openDb, initializeDb } from '../../lib/db';

export default async function handler(req, res) {
  try {
    const db = await initializeDb();
    if (req.method === 'GET') {
      const { userId } = req.query;
      if (!userId) return res.status(400).json({ error: 'Missing userId' });
      const notifs = await db.all('SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC', [userId]);
      return res.status(200).json(notifs);
    } else if (req.method === 'PUT') {
      const { id } = req.body;
      await db.run('UPDATE notifications SET read = 1 WHERE id = ?', [id]);
      return res.status(200).json({ success: true });
    } else {
      res.status(405).end();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
