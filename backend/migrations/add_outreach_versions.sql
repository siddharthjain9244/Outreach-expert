CREATE TABLE IF NOT EXISTS outreach_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  outreach_id INT NOT NULL,
  user_id INT NOT NULL,
  version_number INT NOT NULL,
  email_subject VARCHAR(500) NOT NULL,
  email_body LONGTEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (outreach_id) REFERENCES outreach_history(id) ON DELETE CASCADE,
  INDEX idx_outreach_id (outreach_id),
  INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
