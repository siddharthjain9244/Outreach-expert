-- Drop existing tables if they exist (in correct order due to foreign keys)
-- DROP TABLE IF EXISTS outreach_history;
-- DROP TABLE IF EXISTS job_descriptions;
-- DROP TABLE IF EXISTS companies;
-- DROP TABLE IF EXISTS resume_profiles;
-- DROP TABLE IF EXISTS users;


-- Create users table
-- CREATE TABLE users (
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   name VARCHAR(255) NOT NULL,
--   email VARCHAR(255) UNIQUE NOT NULL,
--   password_hash VARCHAR(255) NOT NULL,
--   target_role VARCHAR(255),
--   resume_path VARCHAR(500),
--   onboarding_completed BOOLEAN DEFAULT FALSE,
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--   INDEX idx_email (email)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -- Create resume_profiles table
-- CREATE TABLE resume_profiles (
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   user_id INT UNIQUE NOT NULL,
--   full_name VARCHAR(255),
--   current_role VARCHAR(255),
--   current_company VARCHAR(255),
--   years_of_experience VARCHAR(100),
--   education JSON,
--   job_history JSON,
--   skills JSON,
--   projects JSON,
--   achievements JSON,
--   links JSON,
--   parsing_status ENUM('uploading', 'parsing', 'completed', 'failed') DEFAULT 'uploading',
--   parsing_error TEXT,
--   last_parsed_at TIMESTAMP,
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--   FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
--   INDEX idx_user_id (user_id)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -- Create companies table (cache company news to avoid repeated API calls)
-- CREATE TABLE companies (
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   name VARCHAR(255) UNIQUE NOT NULL,
--   news_summary LONGTEXT,
--   last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   INDEX idx_name (name),
--   INDEX idx_last_updated (last_updated)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -- Create job_descriptions table (cache raw and refined job descriptions)
-- CREATE TABLE job_descriptions (
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   job_url VARCHAR(500),
--   raw_description LONGTEXT NOT NULL,
--   refined_description LONGTEXT NOT NULL,
--   company_id INT,
--   company_name VARCHAR(255),
--   position VARCHAR(255),
--   location VARCHAR(255),
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--   FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
--   INDEX idx_job_url (job_url),
--   INDEX idx_company_id (company_id),
--   INDEX idx_company_name (company_name),
--   INDEX idx_created_at (created_at)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -- Create outreach_history table (references cached data via IDs + soft delete)
-- CREATE TABLE outreach_history (
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   user_id INT NOT NULL,
--   company_id INT NOT NULL,
--   job_description_id INT NOT NULL,
--   target_role VARCHAR(255),
--   email_subject VARCHAR(500),
--   email_body LONGTEXT,
--   status ENUM('active', 'deleted') DEFAULT 'active',
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--   FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
--   FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
--   FOREIGN KEY (job_description_id) REFERENCES job_descriptions(id) ON DELETE CASCADE,
--   INDEX idx_user_id (user_id),
--   INDEX idx_status (status),
--   INDEX idx_created_at (created_at),
--   INDEX idx_user_status (user_id, status)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Gmail integrations (one per user, stores encrypted OAuth tokens)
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

-- Add phone column to resume_profiles if it doesn't exist
ALTER TABLE resume_profiles ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

SET FOREIGN_KEY_CHECKS=1;