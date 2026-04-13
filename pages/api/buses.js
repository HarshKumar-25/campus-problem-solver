import { openDb, initializeDb } from '../../lib/db';

export default async function handler(req, res) {
  try {
    const db = await initializeDb();
    if (req.method === 'GET') {
      const buses = await db.all('SELECT * FROM buses');
      return res.status(200).json(buses.map(b => ({ ...b, timings: JSON.parse(b.timings) })));
    } else if (req.method === 'POST') {
      const { route, timings, driver, busId } = req.body;
      await db.run(
        'INSERT INTO buses (route, timings, driver, busId) VALUES (?, ?, ?, ?)',
        [route, JSON.stringify(timings), driver, busId]
      );
      return res.status(201).json({ success: true });
    } else if (req.method === 'PUT') {
      const { id, timings } = req.body;
      await db.run('UPDATE buses SET timings = ? WHERE id = ?', [JSON.stringify(timings), id]);
      return res.status(200).json({ success: true });
    } else {
      res.status(405).end();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
