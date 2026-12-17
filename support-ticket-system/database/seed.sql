USE support_ticket_db;

INSERT INTO users (name, email, password_hash, role)
VALUES
('Demo Agent', 'agent@example.com', '$2a$10$ps/kCdXvXtEQH/THJobffuiDENUYxhn7DnVPlOj.zlU4w85H35vwe', 'agent'),
('Demo Customer', 'customer@example.com', '$2a$10$ps/kCdXvXtEQH/THJobffuiDENUYxhn7DnVPlOj.zlU4w85H35vwe', 'customer')
ON DUPLICATE KEY UPDATE name=VALUES(name);

INSERT INTO tickets (user_id, subject, description, priority, status, assigned_to)
SELECT c.id, 'Unable to access account', 'I cannot log into my account after resetting the password.', 'high', 'open', a.id
FROM users c CROSS JOIN users a
WHERE c.email='customer@example.com' AND a.email='agent@example.com'
AND NOT EXISTS (SELECT 1 FROM tickets WHERE subject='Unable to access account');

INSERT INTO ticket_comments (ticket_id, user_id, comment)
SELECT t.id, a.id, 'Thanks for contacting support. We are looking into this issue.'
FROM tickets t CROSS JOIN users a
WHERE t.subject='Unable to access account' AND a.email='agent@example.com'
AND NOT EXISTS (
    SELECT 1 FROM ticket_comments tc WHERE tc.ticket_id=t.id
);
