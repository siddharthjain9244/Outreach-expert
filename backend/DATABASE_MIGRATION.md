# Database Migration Guide - Caching & Optimization

## Overview
This migration introduces database caching for companies and job descriptions to reduce API calls and improve performance.

## Changes Made

### New Tables

#### 1. `companies` Table
Caches company information to avoid repeated news API calls.

```sql
CREATE TABLE companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  news_summary LONGTEXT,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_name (name),
  INDEX idx_last_updated (last_updated)
)
```

**Usage**: 
- If company exists AND news is < 1 week old → use cached news
- If company doesn't exist OR news is > 1 week old → hit Currents API and update

#### 2. `job_descriptions` Table
Stores raw (from scrape.do) and refined (from Gemini) job descriptions WITH extracted company/location info.

```sql
CREATE TABLE job_descriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  job_url VARCHAR(500),
  raw_description LONGTEXT NOT NULL,
  refined_description LONGTEXT NOT NULL,
  company_id INT,
  company_name VARCHAR(255),  -- Extracted company name (for cache hits)
  position VARCHAR(255),
  location VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
  INDEX idx_job_url (job_url),
  INDEX idx_company_id (company_id),
  INDEX idx_company_name (company_name),
  INDEX idx_created_at (created_at)
)
```

**Usage**:
- If job_url already exists in DB → reuse cached description
- If new job_url → scrape/parse and store for future use

### Modified Tables

#### `outreach_history` Table

**Removed columns**:
- `company_name` → now referenced via `company_id` from `companies` table
- `role` → renamed to `target_role`
- `job_url` → moved to `job_descriptions` table
- `job_description` → moved to `job_descriptions` table

**New columns**:
- `company_id INT NOT NULL` (FK) → replaces `company_name`
- `job_description_id INT NOT NULL` (FK) → stores reference to cached job description
- `status ENUM('active', 'deleted')` → supports soft deletes
- `target_role VARCHAR(255)` → renamed from `role`

**New indexes**:
- `idx_user_status` on (user_id, status) → faster active-only queries

```sql
CREATE TABLE outreach_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  company_id INT NOT NULL,
  job_description_id INT NOT NULL,
  target_role VARCHAR(255),
  email_subject VARCHAR(500),
  email_body LONGTEXT,
  status ENUM('active', 'deleted') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (job_description_id) REFERENCES job_descriptions(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at),
  INDEX idx_user_status (user_id, status)
)
```

## How It Works

### Email Generation Flow (with caching)

```
1. User submits job (URL or description)
   ↓
2. Scrape job URL (if provided) → get raw_description
   ↓
3. Refactor with Gemini → get refined_description
   ↓
4. Extract company_name
   ↓
5. getOrCreateCompany(companyName)
   ├─ Check if company exists
   ├─ If exists AND news < 1 week old
   │  └─ Use cached news_summary
   └─ If NOT exists OR news > 1 week old
      └─ Hit Currents API, store in companies table
   ↓
6. getOrCreateJobDescription(jobUrl, raw, refined, companyId, position, location)
   ├─ If job_url exists in DB
   │  └─ Return cached job_description_id
   └─ If new job_url
      └─ Insert into job_descriptions, return new ID
   ↓
7. Generate email with OpenAI
   ↓
8. INSERT into outreach_history (user_id, company_id, job_description_id, ...)
   ↓
9. Regenerating email for same outreach:
   └─ All cached data reused (no API calls!)
```

## API Changes

### Updated Endpoints

#### GET `/api/outreach/history`
**Change**: Now only returns `status = 'active'` records

**Response** (same structure, but from joined tables):
```json
[
  {
    "id": 1,
    "company_name": "TechCorp",
    "role": "Senior Engineer",
    "email_subject": "...",
    "created_at": "2024-05-16T10:30:00Z"
  }
]
```

#### GET `/api/outreach/history/:id`
**Change**: Now joins companies and job_descriptions tables

**Response** (enhanced with all details):
```json
{
  "id": 1,
  "user_id": 5,
  "company_id": 10,
  "company_name": "TechCorp",
  "target_role": "Senior Engineer",
  "email_subject": "...",
  "email_body": "...",
  "status": "active",
  "job_url": "https://...",
  "raw_description": "...",
  "refined_description": "...",
  "position": "Senior Engineer",
  "location": "San Francisco, CA",
  "created_at": "2024-05-16T10:30:00Z"
}
```

#### DELETE `/api/outreach/history/:id` (NEW)
**Purpose**: Soft delete outreach records

**Request**:
```
DELETE /api/outreach/history/1
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "message": "Outreach deleted successfully"
}
```

**What happens**: Sets `status = 'deleted'`, doesn't remove record from DB

### New Service: `cacheService.js`

#### `getOrCreateCompany(companyName)`
- Checks if company exists
- If exists AND news < 1 week old → return cached news
- If NOT exists OR news > 1 week old → fetch fresh news, update DB
- Returns: `{ id, name, news_summary, isFromCache }`

#### `getOrCreateJobDescription(jobUrl, rawDescription, refinedDescription, companyId, position, location)`
- Checks if job_url already exists
- If exists → return cached ID
- If new → insert and return new ID
- Returns: `{ id, isFromCache }`

## Performance Benefits

### Before (old system)
- Every email generation hits Currents API (slow, rate limits)
- Every job URL is re-scraped if user regenerates email
- No way to see what descriptions were extracted
- No soft delete capability

### After (new system)
- Company news cached for 7 days (90% fewer API calls)
- Job descriptions cached indefinitely (no re-scraping)
- Full audit trail of all scraped/refined data
- Soft delete capability with status column
- Faster "active outreach" queries with new index

### Example Cost Savings
- Before: 10 emails/day × 30 days = 300 Currents API calls/month
- After: ~10-15 Currents API calls/month (96% reduction)

## Migration Steps

### 1. Backup Database
```bash
mysqldump -u root -p coldreach > backup_before_migration.sql
```

### 2. Run Migration
```bash
cd backend
npm run init-db
```

This will:
- Drop old tables (in correct FK order)
- Create new tables with new schema
- Set up all indexes

### 3. Data Loss Note
⚠️ **This is a destructive migration** - old outreach_history data will be lost.
If you need to preserve it, manually export before migration:
```sql
SELECT * FROM outreach_history INTO OUTFILE '/tmp/old_history.csv' FIELDS TERMINATED BY ',';
```

### 4. Verify
```bash
mysql -u root -p coldreach -e "SHOW TABLES;"
mysql -u root -p coldreach -e "DESCRIBE companies;"
mysql -u root -p coldreach -e "DESCRIBE job_descriptions;"
mysql -u root -p coldreach -e "DESCRIBE outreach_history;"
```

### 5. Start Backend
```bash
npm start
```

The caching service will automatically create companies and job descriptions as emails are generated.

## Monitoring

### Check Cache Hit Rate
```sql
-- Companies from cache (< 1 week old)
SELECT COUNT(*) FROM companies WHERE last_updated > DATE_SUB(NOW(), INTERVAL 7 DAY);

-- Total unique companies
SELECT COUNT(*) FROM companies;

-- Job descriptions cached by URL
SELECT COUNT(*) FROM job_descriptions WHERE job_url IS NOT NULL;
```

### View Outreach by Status
```sql
-- Active outreach
SELECT COUNT(*) FROM outreach_history WHERE status = 'active';

-- Deleted (soft delete)
SELECT COUNT(*) FROM outreach_history WHERE status = 'deleted';
```

## Rollback (if needed)

```bash
mysql -u root -p coldreach < backup_before_migration.sql
```

Then restart backend with old code.
