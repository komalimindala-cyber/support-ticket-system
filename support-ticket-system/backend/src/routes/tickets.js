const express = require('express');
const pool = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const PRIORITIES = ['low', 'medium', 'high'];

function validId(value) {
  return /^\\d+$/.test(String(value)) && Number(value) > 0;
}

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, priority, search } = req.query;
    let sql = `
      SELECT t.*, c.name AS customer_name, c.email AS customer_email,
             a.name AS agent_name
      FROM tickets t
      JOIN users c ON t.user_id=c.id
      LEFT JOIN users a ON t.assigned_to=a.id
    `;
    const conditions = [];
    const params = [];

    if (req.user.role === 'customer') {
      conditions.push('t.user_id=?');
      params.push(req.user.id);
    }
    if (status) { conditions.push('t.status=?'); params.push(status); }
    if (priority) { conditions.push('t.priority=?'); params.push(priority); }
    if (search) {
      conditions.push('(t.subject LIKE ? OR t.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY t.updated_at DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Could not load tickets' });
  }
});

router.post('/', authenticate, authorize('customer'), async (req, res) => {
  try {
    const { subject, description, priority='medium' } = req.body;
    if (typeof subject !== 'string' || typeof description !== 'string' || !subject.trim() || !description.trim() || !PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Subject, description and valid priority are required' });
    }
    const [result] = await pool.query(
      'INSERT INTO tickets (user_id,subject,description,priority) VALUES (?,?,?,?)',
      [req.user.id, subject.trim(), description.trim(), priority]
    );
    res.status(201).json({ id: result.insertId, message: 'Ticket created' });
  } catch {
    res.status(500).json({ message: 'Could not create ticket' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid ticket id' });
  try {
    const [rows] = await pool.query(`
      SELECT t.*, c.name AS customer_name, c.email AS customer_email, a.name AS agent_name
      FROM tickets t JOIN users c ON t.user_id=c.id
      LEFT JOIN users a ON t.assigned_to=a.id
      WHERE t.id=?
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ message: 'Ticket not found' });
    const ticket = rows[0];
    if (req.user.role === 'customer' && ticket.user_id !== req.user.id) {
      return res.status(403).json({ message: 'You cannot access this ticket' });
    }
    res.json(ticket);
  } catch {
    res.status(500).json({ message: 'Could not load ticket' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid ticket id' });
  try {
    const [found] = await pool.query('SELECT * FROM tickets WHERE id=?', [req.params.id]);
    if (!found.length) return res.status(404).json({ message: 'Ticket not found' });
    const ticket = found[0];

    if (req.user.role === 'customer' && ticket.user_id !== req.user.id) {
      return res.status(403).json({ message: 'You cannot update this ticket' });
    }

    if (req.user.role === 'customer') {
      if (req.body.subject) await pool.query('UPDATE tickets SET subject=? WHERE id=?', [req.body.subject, req.params.id]);
    } else {
      const allowedStatus = ['open','in_progress','resolved','closed'];
      const allowedPriority = ['low','medium','high'];
      if (req.body.status && !allowedStatus.includes(req.body.status)) return res.status(400).json({ message:'Invalid status' });
      if (req.body.priority && !allowedPriority.includes(req.body.priority)) return res.status(400).json({ message:'Invalid priority' });

      const fields = [];
      const params = [];
      if (req.body.status) { fields.push('status=?'); params.push(req.body.status); }
      if (req.body.priority) { fields.push('priority=?'); params.push(req.body.priority); }
      if (req.body.assigned_to !== undefined) { fields.push('assigned_to=?'); params.push(req.body.assigned_to || null); }
      if (fields.length) {
        params.push(req.params.id);
        await pool.query(`UPDATE tickets SET ${fields.join(', ')} WHERE id=?`, params);
      }
    }
    res.json({ message: 'Ticket updated' });
  } catch {
    res.status(500).json({ message: 'Could not update ticket' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid ticket id' });
    const [found] = await pool.query('SELECT user_id FROM tickets WHERE id=?', [req.params.id]);
    if (!found.length) return res.status(404).json({ message:'Ticket not found' });
    if (req.user.role !== 'agent' && found[0].user_id !== req.user.id) return res.status(403).json({ message:'Forbidden' });
    await pool.query('DELETE FROM tickets WHERE id=?', [req.params.id]);
    res.json({ message:'Ticket deleted' });
  } catch {
    res.status(500).json({ message:'Could not delete ticket' });
  }
});

router.put('/:id/assign', authenticate, authorize('agent'), async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid ticket id' });
    const assignedTo = req.body.assigned_to;
    if (assignedTo !== null && assignedTo !== undefined && (!validId(assignedTo))) {
      return res.status(400).json({ message: 'Invalid agent id' });
    }
    const [ticket] = await pool.query('SELECT id FROM tickets WHERE id=?', [req.params.id]);
    if (!ticket.length) return res.status(404).json({ message: 'Ticket not found' });

    if (assignedTo == null) {
      await pool.query('UPDATE tickets SET assigned_to=NULL WHERE id=?', [req.params.id]);
    } else {
      const [agents] = await pool.query(
        "SELECT id FROM users WHERE id=? AND role='agent'",
        [assignedTo]
      );
      if (!agents.length) return res.status(400).json({ message: 'Assigned user must be an agent' });
      await pool.query('UPDATE tickets SET assigned_to=? WHERE id=?', [assignedTo, req.params.id]);
    }
    res.json({ message: 'Ticket assignment updated' });
  } catch {
    res.status(500).json({ message: 'Could not assign ticket' });
  }
});

router.get('/:id/comments', authenticate, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid ticket id' });
  const [tickets] = await pool.query('SELECT user_id FROM tickets WHERE id=?', [req.params.id]);
  if (!tickets.length) return res.status(404).json({ message:'Ticket not found' });
  if (req.user.role === 'customer' && tickets[0].user_id !== req.user.id) return res.status(403).json({ message:'Forbidden' });

  const [rows] = await pool.query(`
    SELECT tc.*, u.name AS user_name, u.role
    FROM ticket_comments tc JOIN users u ON tc.user_id=u.id
    WHERE tc.ticket_id=? ORDER BY tc.created_at ASC
  `, [req.params.id]);
  res.json(rows);
});

router.post('/:id/comments', authenticate, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid ticket id' });
  const { comment } = req.body;
  if (!comment || !comment.trim()) return res.status(400).json({ message:'Comment is required' });

  const [tickets] = await pool.query('SELECT user_id FROM tickets WHERE id=?', [req.params.id]);
  if (!tickets.length) return res.status(404).json({ message:'Ticket not found' });
  if (req.user.role === 'customer' && tickets[0].user_id !== req.user.id) return res.status(403).json({ message:'Forbidden' });

  const [result] = await pool.query(
    'INSERT INTO ticket_comments (ticket_id,user_id,comment) VALUES (?,?,?)',
    [req.params.id, req.user.id, comment.trim()]
  );
  res.status(201).json({ id: result.insertId, message:'Comment added' });
});

module.exports = router;
