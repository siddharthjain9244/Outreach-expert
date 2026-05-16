# ColdReach Setup Guide

## Step 1: Create MySQL Database (Automated)

```bash
cd backend
npm run init-db
```

This command:
1. Creates database `coldreach` (if not exists)
2. Creates all required tables with optimized schema:
   - `users` - User accounts & auth
   - `resume_profiles` - Parsed resume data
   - `companies` - Cached company news (smart caching)
   - `job_descriptions` - Cached job descriptions (prevents re-scraping)
   - `outreach_history` - Email history with soft deletes
3. Sets up all indexes for performance

**No manual SQL needed!** All schema is in `init-db.sql`.

**See `DATABASE_MIGRATION.md`** for details on the caching strategy and how to monitor it.

## Step 2: Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy and configure environment
cp .env.example .env

# Edit .env with:
# 1. Database credentials (DB_HOST, DB_USER, DB_PASSWORD)
# 2. JWT_SECRET (generate a random string or use: $(openssl rand -base64 32))
# 3. OPENAI_API_KEY from https://platform.openai.com/api-keys
# 4. SCRAPE_DO_API_KEY from https://scrape.do
# 5. CURRENTS_API_KEY from https://currentsapi.services

# Start backend (runs on http://localhost:5000)
npm start
# For development with auto-reload: npm run dev
```

## Step 3: Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy environment file
cp .env.local.example .env.local

# Start frontend (runs on http://localhost:3000)
npm run dev
```

## Step 4: Get API Keys

All three external APIs have free tiers:

### OpenAI API
1. Go to https://platform.openai.com
2. Sign up/login
3. Create API key
4. Add to backend `.env` as `OPENAI_API_KEY`

### scrape.do API
1. Go to https://scrape.do
2. Sign up for free account
3. Get API key from dashboard
4. Add to backend `.env` as `SCRAPE_DO_API_KEY`

### Currents API
1. Go to https://currentsapi.services
2. Sign up for free tier
3. Get API key
4. Add to backend `.env` as `CURRENTS_API_KEY`

## Verification Checklist

### Database & Backend Setup
- [ ] Run `npm run init-db` → "Database initialized successfully"
- [ ] Check tables created: `mysql -u root coldreach -e "SHOW TABLES;"`
  - Should see: users, resume_profiles, companies, job_descriptions, outreach_history
- [ ] Backend `.env` configured with all required keys
- [ ] Backend running: `npm start` → "Server running on port 5000"

### Frontend Setup
- [ ] Frontend running: `npm run dev` → "ready - started server on 0.0.0.0:3000"
- [ ] Open http://localhost:3000 → landing page displays

### Feature Verification
- [ ] Click "Sign Up" → signup form appears
- [ ] Upload PDF resume → file accepted
- [ ] Sign up successful → onboarding journey starts
- [ ] Onboarding: Loading → Review → Success screens appear
- [ ] Dashboard loads → profile shows parsed resume data
- [ ] Click "Generate New Email"
- [ ] First email generation with new company:
  - [ ] Takes ~5-10 seconds (hits Currents API)
  - [ ] Check console: "Company news fetched successfully" + company record created
  - [ ] Email generated successfully
- [ ] Click "Copy Email" → copied to clipboard
- [ ] View outreach history → email listed
- [ ] Generate same company again:
  - [ ] Takes ~2-3 seconds (uses CACHED news)
  - [ ] Check console: "Company found in cache" ✨ (NO API CALL)
- [ ] Generate same job URL again:
  - [ ] Job description CACHED
  - [ ] Check console: "Job description found in cache" ✨

### Soft Delete Verification
- [ ] In outreach history, click delete on an email
- [ ] Email disappears from "Active" list
- [ ] Check database: `SELECT * FROM outreach_history WHERE status='active'` → email not listed
- [ ] Check database: `SELECT * FROM outreach_history WHERE status='deleted'` → email listed (soft delete working ✨)

### Cache Effectiveness
- [ ] Monitor cache hit rate:
  ```bash
  # Check companies cache
  mysql coldreach -e "SELECT COUNT(*) as total, 
    SUM(IF(last_updated > DATE_SUB(NOW(), INTERVAL 7 DAY), 1, 0)) as fresh 
    FROM companies;"
  ```
- [ ] After 5+ emails: should see cache hit rate > 80%

## Troubleshooting

### Backend Issues

**"Error: connect ECONNREFUSED 127.0.0.1:3306"**
- MySQL isn't running. Start it: `brew services start mysql` (macOS)

**"Error: ER_ACCESS_DENIED_FOR_USER"**
- Wrong DB credentials. Check DB_USER and DB_PASSWORD in `.env`

**"Error: ER_NO_DB_ERROR"**
- Database not created. Run the SQL commands from Step 1

### Frontend Issues

**"Failed to generate email: Invalid API key"**
- OpenAI API key is invalid or missing
- Check OPENAI_API_KEY in backend `.env`

**"Could not scrape job URL"**
- scrape.do API key invalid or URL unreachable
- Check SCRAPE_DO_API_KEY and try a valid job URL

**"CORS error"**
- Backend not running on port 5000
- Check next.config.ts rewrites are pointing to http://localhost:5000

### File Upload Issues

**"Error: Only PDF, DOC, and DOCX files allowed"**
- Resume file type not supported. Use .pdf, .doc, or .docx

**"No such file or directory: uploads/resumes"**
- Directory exists but has permission issues
- Run: `chmod 755 backend/uploads/resumes`

## Development Tips

### Add Test User Quickly

```bash
# Instead of UI signup, insert directly to MySQL:
USE coldreach;
INSERT INTO users (name, email, password_hash, target_role) VALUES (
  'Test User',
  'test@example.com',
  '$2b$12$KIXxPfCzCCL8EcK...', -- bcrypt hash of "password"
  'Engineer'
);
```

### Mock External API Responses

Edit the service files to return mock data:

**newsService.js**:
```js
const getCompanyNews = async (companyName) => {
  return `
- Company announced new AI initiative
- Raised Series B funding
- Expanded engineering team
  `;
};
```

**scrapeService.js**:
```js
const scrapeJob = async (jobUrl) => {
  return `
Senior Engineer
At TechCorp
We're looking for...
  `;
};
```

### Debug OpenAI Prompts

Add logging to `aiService.js`:
```js
console.log('Prompt:', prompt);
console.log('Response:', content);
```

## Next Steps

1. **Customize landing page**: Edit components in `frontend/components/`
2. **Add email templates**: Create templates in a new `services/emailTemplates.js`
3. **Implement email sending**: Use SendGrid or Mailgun in outreachController
4. **Add user profile**: Create `/dashboard/profile` page
5. **Analytics**: Track email open rates and responses
6. **Bulk generation**: Allow uploading multiple job descriptions

## Documentation

- Full feature details: see `README.md`
- API endpoints: see `README.md` - API Endpoints section
- Tech decisions: see `.claude/plans/linked-puzzling-valley.md`
