import { openDb, initializeDb } from '../../lib/db';

// Set payload limits if passing images
export const config = {
  api: { bodyParser: { sizeLimit: '10mb' } },
};

export default async function handler(req, res) {
  try {
    const db = await initializeDb();

    if (req.method === 'GET') {
      const rows = await db.all('SELECT * FROM issues ORDER BY createdAt DESC');
      // Fetch timelines
      const timelines = await db.all('SELECT * FROM timeline');
      
      const issues = rows.map(r => ({
        ...r,
        timeline: timelines.filter(t => t.issueId === r.id).map(t => ({ status: t.status, message: t.message, by: t.byUser, time: t.time })),
        feedback: r.feedbackRating ? { rating: r.feedbackRating, comment: r.feedbackComment } : null,
        aiClassification: { category: r.category, confidence: r.aiConfidence || 0.9, dept: r.department }
      }));
      return res.status(200).json(issues);
    } 
    else if (req.method === 'POST') {
      const { title, description, category, priority, userId, userName, department, imageData, confidence } = req.body;
      const id = 'ISS-' + Math.random().toString(36).substr(2,6).toUpperCase();
      const now = new Date().toISOString();
      const status = 'submitted';

      await db.run(
        'INSERT INTO issues (id, title, description, category, priority, userId, userName, department, status, imageData, adminResponse, feedbackRating, feedbackComment, aiConfidence, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, title, description, category, priority || 'medium', userId, userName, department || 'Administration', status, imageData || null, '', null, null, confidence || null, now, now]
      );

      await db.run(
        'INSERT INTO timeline (issueId, status, message, byUser, time) VALUES (?, ?, ?, ?, ?)',
        [id, status, 'Issue submitted successfully', userName, now]
      );

      return res.status(201).json({ id });
    }
    else if (req.method === 'PUT') {
      const { id, type } = req.body;
      const now = new Date().toISOString();
      
      if (type === 'updateStatus') {
        const { status, adminResponse, updatedBy, timelineMessage } = req.body;
        
        await db.run(
          'UPDATE issues SET status = ?, adminResponse = ?, updatedAt = ? WHERE id = ?',
          [status, adminResponse, now, id]
        );
        
        await db.run(
          'INSERT INTO timeline (issueId, status, message, byUser, time) VALUES (?, ?, ?, ?, ?)',
          [id, status, timelineMessage, updatedBy, now]
        );

        // Also create a notification IF status is resolved
        if (status === 'resolved') {
          const issue = await db.get('SELECT userId, title FROM issues WHERE id = ?', [id]);
          if (issue) {
             await db.run(
               'INSERT INTO notifications (userId, message, createdAt) VALUES (?, ?, ?)',
               [issue.userId, `Your issue "${issue.title}" has been resolved.`, now]
             );
          }
        }
      } 
      else if (type === 'feedback') {
        const { rating, comment } = req.body;
        await db.run(
          'UPDATE issues SET feedbackRating = ?, feedbackComment = ?, updatedAt = ? WHERE id = ?',
          [rating, comment || '', now, id]
        );
      }
      return res.status(200).json({ success: true });
    }
    else {
      res.setHeader('Allow', ['GET', 'POST', 'PUT']);
      res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
