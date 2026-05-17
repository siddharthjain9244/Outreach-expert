SET FOREIGN_KEY_CHECKS=0;
CREATE TABLE IF NOT EXISTS gmail_integrations (
  id                        INT AUTO_INCREMENT PRIMARY KEY,
  user_id                   INT NOT NULL UNIQUE,
  client_id                 VARCHAR(500) NOT NULL,
  client_secret             TEXT NOT NULL,       -- AES-256-CBC encrypted
  access_token              TEXT,                -- AES-256-CBC encrypted
  refresh_token             TEXT,                -- AES-256-CBC encrypted
  access_token_expires_at   DATETIME,
  refresh_token_expires_at  DATETIME,
  scope                     VARCHAR(1000),
  token_type                VARCHAR(50) DEFAULT 'Bearer',
  gmail_email               VARCHAR(255),
  is_active                 BOOLEAN DEFAULT FALSE,
  created_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_gmail_user_id        (user_id),
  INDEX idx_gmail_access_expires (access_token_expires_at),
  INDEX idx_gmail_is_active      (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Gmail send tracking (tracks each email sent via Gmail)
CREATE TABLE IF NOT EXISTS gmail_threads (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  outreach_id      INT NOT NULL,
  gmail_thread_id  VARCHAR(255) NOT NULL,
  gmail_message_id VARCHAR(255) NOT NULL,
  recipient_email  VARCHAR(255) NOT NULL,       -- who it was sent to
  from_email       VARCHAR(255),                -- which Gmail account sent it
  sent_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (outreach_id) REFERENCES outreach_history(id) ON DELETE CASCADE,
  INDEX idx_thread_outreach_id (outreach_id),
  INDEX idx_gmail_thread_id    (gmail_thread_id),
  INDEX idx_sent_at            (sent_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS=1;