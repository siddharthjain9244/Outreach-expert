-- ============================================
-- PHASE 1: Create New Recruiter Tables
-- ============================================
-- (Old tables renamed via init-db.js if they exist)

-- Recruiter contacts, scoped per user+company
CREATE TABLE IF NOT EXISTS recruiters (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  company_id   INT NOT NULL,
  name         VARCHAR(255) NOT NULL,
  email        VARCHAR(255),
  linkedin_url VARCHAR(500),
  title        VARCHAR(255),
  notes        TEXT,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  INDEX idx_user_company (user_id, company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Link outreaches to recruiters
CREATE TABLE IF NOT EXISTS outreach_recruiters (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  outreach_id   INT NOT NULL,
  recruiter_id  INT NOT NULL,
  user_id       INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_outreach_recruiter (outreach_id, recruiter_id),
  FOREIGN KEY (outreach_id)  REFERENCES outreach_history(id) ON DELETE CASCADE,
  FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- PHASE 2: Create New Gmail Tables
-- ============================================

-- Gmail conversation threads (one per recruiter per outreach)
CREATE TABLE IF NOT EXISTS gmail_threads (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  outreach_id   INT NOT NULL,
  recruiter_id  INT NOT NULL,
  gmail_thread_id VARCHAR(255) NOT NULL UNIQUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_outreach_recruiter (outreach_id, recruiter_id),
  FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (outreach_id)  REFERENCES outreach_history(id) ON DELETE CASCADE,
  FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE,
  INDEX idx_gmail_thread_id (gmail_thread_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Individual messages (all versions sent + all replies)
CREATE TABLE IF NOT EXISTS gmail_messages (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  gmail_thread_id     INT NOT NULL,
  gmail_message_id    VARCHAR(255) NOT NULL UNIQUE,
  outreach_version_id INT,
  direction           ENUM('outgoing', 'incoming') NOT NULL,
  subject             VARCHAR(500),
  body                LONGTEXT,
  sent_at             TIMESTAMP NOT NULL,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gmail_thread_id)     REFERENCES gmail_threads(id) ON DELETE CASCADE,
  FOREIGN KEY (outreach_version_id) REFERENCES outreach_versions(id) ON DELETE SET NULL,
  INDEX idx_thread_id (gmail_thread_id),
  INDEX idx_sent_at (sent_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- PHASE 3: Create Event Timeline Table
-- ============================================

-- Immutable event timeline
CREATE TABLE IF NOT EXISTS outreach_events (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  outreach_id INT NOT NULL,
  user_id     INT NOT NULL,
  event_type  ENUM(
    'generated', 'edited', 'regenerated',
    'version_saved', 'version_restored',
    'sent', 'recruiter_linked', 'recruiter_unlinked'
  ) NOT NULL,
  metadata    JSON,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (outreach_id) REFERENCES outreach_history(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_outreach_id (outreach_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
