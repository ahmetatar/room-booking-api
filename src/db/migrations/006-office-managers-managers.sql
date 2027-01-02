CREATE TABLE managers (
  user_id INTEGER PRIMARY KEY REFERENCES users (id)
) STRICT;
-- A product that has accounts already: the one with the lowest id.
INSERT INTO managers (user_id) SELECT id FROM users ORDER BY id LIMIT 1;
-- Part of the statement that adds the first account, so that of first accounts at the same time exactly one is a manager.
-- Accounts are never removed, so only the first one ever finds itself alone.
CREATE TRIGGER first_account_manages AFTER INSERT ON users
WHEN NOT EXISTS (SELECT 1 FROM users WHERE id <> NEW.id)
BEGIN
  INSERT INTO managers (user_id) VALUES (NEW.id);
END;
