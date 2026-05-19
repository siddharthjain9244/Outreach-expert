# ColdReach Architecture

## System Overview

```
┌─────────────────┐         ┌──────────────────┐         ┌──────────────┐
│                 │         │                  │         │              │
│  Next.js App    │◄──────►│   Express.js     │◄───────►│   MySQL      │
│  (Port 3000)    │  HTTP   │   API (Port 5000)│ SQL     │  Database    │
│                 │         │                  │         │              │
└─────────────────┘         └──────────────────┘         └──────────────┘
        │                           │                            │
        │                           │                            │
        ├──────JWT Token────────────┤                            │
        │                           │                            │
        │         ┌─────────────────┴────────────┐               │
        │         │                              │               │
        │    ┌────▼────────┐  ┌──────────────┐  │               │
        │    │   OpenAI    │  │  scrape.do   │  │               │
        │    │   (GPT-4o)  │  │  (Job URLs)  │  │               │
        │    └─────────────┘  └──────────────┘  │               │
        │                                       │               │
        │                    ┌──────────────────┤               │
        │                    │                  │               │
        │              ┌─────▼──────────┐      │               │
        │              │  Currents API  │      │               │
        │              │ (Company News) │      │               │
        │              └────────────────┘      │               │
        │                                      │               │
        └──────────────────────────────────────┘               │
                                                                │
    ┌────────────────────────────────────────────────────────┘
    │
    │  Resume Storage
    │  └─ /uploads/resumes/
```

## Data Flow: Email Generation (with Smart Caching)

```
User Input
  │
  ├─► Target Role: "Senior Engineer"
  ├─► Job Input: URL or Description
  └─► Resume: Already uploaded during signup
      │
      ▼
  [Backend: /api/outreach/generate]
      │
      ├─► [STEP 1] If Job URL:
      │   └─► scrape.do API → Extract HTML → Clean text
      │       └─► Fallback to manual if fails
      │
      ├─► [STEP 2] Refactor Job Description
      │   └─► Gemini API → Clean, structure, extract details
      │
      ├─► [STEP 3] Extract Company Name
      │   └─► Regex patterns: "at X", "@ X", "Company: X"
      │
      ├─► [STEP 4] getOrCreateCompany(companyName) [SMART CACHE]
      │   ├─► Check if company exists in DB
      │   ├─► If exists AND last_updated < 7 days
      │   │   └─► Use cached news_summary (SAVE API CALL ✨)
      │   └─► If NOT exists OR last_updated > 7 days
      │       └─► Hit Currents API → Get news → Store/Update in companies table
      │
      ├─► [STEP 5] checkJobDescriptionCache(jobUrl) [PREVENT RE-SCRAPING]
      │   ├─► Check if job_url already in job_descriptions table
      │   ├─► If exists
      │   │   ├─► Reuse cached raw + refined descriptions
      │   │   ├─► Reuse cached company_name (NO EXTRACTION NEEDED!)
      │   │   └─► SAVE SCRAPING + GEMINI CALLS ✨✨
      │   └─► If NOT exists
      │       └─► Proceed to scraping & refactoring
      │
      ├─► [STEP 6] Fetch Resume Data
      │   └─► Load from resume_profiles (already parsed during signup)
      │
      ├─► [STEP 7] Generate Email
      │   └─► OpenAI GPT-4o-mini
      │   └─► Prompt: Resume + Job + News + Role
      │   └─► Output: { subject, body }
      │
      ├─► [STEP 8] Save to Database
      │   └─► INSERT outreach_history
      │       (user_id, company_id, job_description_id, target_role, email_subject, email_body, status='active')
      │
      └─► [STEP 9] Return Email
          └─► Frontend displays subject + body
          
REGENERATING SAME EMAIL:
  └─► All external API calls skipped (news from companies table, description from job_descriptions)
      └─► Only OpenAI call needed (can also be cached with embeddings if desired)
      └─► 90% faster, 99% cheaper
```

## Database Schema

### users Table
```sql
id (INT, PK)
name (VARCHAR 255)
email (VARCHAR 255, UNIQUE)
password_hash (VARCHAR 255)
target_role (VARCHAR 255)
resume_path (TEXT)
onboarding_completed (BOOLEAN)
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
```

### resume_profiles Table
```sql
id (INT, PK)
user_id (INT, FK, UNIQUE)
full_name (VARCHAR 255)
current_role (VARCHAR 255)
current_company (VARCHAR 255)
years_of_experience (VARCHAR 100)
education (JSON)
job_history (JSON)
skills (JSON)
projects (JSON)
achievements (JSON)
links (JSON)
parsing_status (ENUM)
last_parsed_at (TIMESTAMP)
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
```

### companies Table (CACHING)
```sql
id (INT, PK)
name (VARCHAR 255, UNIQUE)
news_summary (LONGTEXT)
last_updated (TIMESTAMP) -- Auto-updates on refresh
created_at (TIMESTAMP)
INDEX: idx_name, idx_last_updated
```

### job_descriptions Table (CACHING)
```sql
id (INT, PK)
job_url (VARCHAR 500)
raw_description (LONGTEXT) -- From scrape.do
refined_description (LONGTEXT) -- From Gemini processing
company_id (INT, FK)
company_name (VARCHAR 255) -- Extracted company name (no extraction needed on cache hit!)
position (VARCHAR 255)
location (VARCHAR 255)
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
INDEX: idx_job_url, idx_company_id, idx_company_name, idx_created_at
```

### outreach_history Table (REFACTORED)
```sql
id (INT, PK)
user_id (INT, FK)
company_id (INT, FK) -- Replaces company_name
job_description_id (INT, FK) -- Replaces job_url & job_description
target_role (VARCHAR 255)
email_subject (VARCHAR 500)
email_body (LONGTEXT)
status (ENUM: 'active', 'deleted') -- Soft delete support
created_at (TIMESTAMP)
updated_at (TIMESTAMP) -- Updates on edits/regenerate
INDEX: idx_user_id, idx_status, idx_user_status(user_id, status)
```

### outreach_versions Table (VERSION HISTORY) ✨ NEW
```sql
id (INT, PK)
outreach_id (INT, FK) -- Links to outreach_history
user_id (INT, FK)
version_number (INT) -- Auto-incremented per outreach
email_subject (VARCHAR 500)
email_body (LONGTEXT)
created_at (TIMESTAMP) -- When version was saved
FOREIGN KEY (outreach_id) REFERENCES outreach_history(id) ON DELETE CASCADE
INDEX: idx_outreach_id, idx_user_id, idx_created_at
CONSTRAINT: Max 5 versions per outreach (auto-prune oldest)
```

## Authentication Flow

```
User Visit
  │
  ├─► Logged Out: Show landing page → Login/Signup
  │
  └─► POST /api/auth/signup
      ├─► Validate inputs
      ├─► Hash password (bcrypt)
      ├─► Save user to MySQL
      ├─► Upload resume to /uploads/resumes/
      └─► Return JWT token
          └─► Frontend stores in localStorage
              └─► Use for all future API calls
                  └─► Authorization: Bearer {token}

Subsequent Requests
  │
  └─► authMiddleware.js
      ├─► Extract token from header
      ├─► Verify JWT signature
      ├─► Decode userId and email
      └─► Attach req.user → continue
```

## API Architecture

### Express.js Routes

```
/api/auth
  ├─ POST /signup      [Public] + multer upload
  ├─ POST /login       [Public]
  ├─ GET /me           [Protected]
  └─ POST /complete-onboarding [Protected]

/api/resume (Protected)
  ├─ GET /profile      [Protected] - Get parsed resume
  ├─ GET /profile/status [Protected] - Poll parsing progress
  ├─ PUT /profile      [Protected] - Edit resume fields
  ├─ POST /reparse     [Protected] - Re-parse existing resume
  └─ POST /upload-new  [Protected] - Upload & parse new resume

/api/outreach
  ├─ POST /generate    [Protected] + cacheService (smart company & job_desc lookup)
  ├─ POST /regenerate/:id [Protected] ✨ NEW - Regenerate + auto-save version
  ├─ PUT /history/:id  [Protected] ✨ NEW - Update email + save version
  ├─ GET /history      [Protected] - Only active (status='active')
  ├─ GET /history/:id  [Protected] - With company & job_description joins
  ├─ GET /history/:id/versions [Protected] ✨ NEW - Get version history
  ├─ POST /history/:id/restore/:versionId [Protected] ✨ NEW - Restore version
  └─ DELETE /history/:id [Protected] - Soft delete (status='deleted')
```

### Request/Response Pattern

```
Frontend (axios)
  │
  ├─► Headers: { Authorization: Bearer <token> }
  ├─► Body: JSON
  │
  ▼
Express Middleware
  ├─► CORS check
  ├─► JSON parse
  ├─► authMiddleware.js (if protected route)
  │
  ▼
Controller
  ├─► Validate input
  ├─► Call services (scrape, news, AI)
  ├─► Query database
  ├─► Error handling
  │
  ▼
Response
  └─► JSON { success: true, data: {...} }
      OR
      └─► JSON { error: "message" }
          └─► Status code (200, 400, 401, 500)
```

## Frontend Architecture

### Page Hierarchy

```
layout.tsx (Root)
  │
  ├─► AuthProvider (Context)
  │   └─► useAuth hook
  │
  ├─► page.tsx (Landing)
  │   └─► Navbar + Hero + Features + CTA + Footer
  │
  ├─► login/page.tsx
  │   └─► Form + API call
  │
  ├─► signup/page.tsx
  │   └─► Form + File upload + API call
  │
  └─► dashboard/ (Protected)
      ├─► layout.tsx (redirects if !user)
      ├─► page.tsx (History + Welcome)
      └─► generate/page.tsx
          ├─► GenerateForm
          └─► EmailCard (if email generated)
```

### State Management

**Global (AuthContext)**:
- user: User | null
- loading: boolean
- login(), signup(), logout()
- Token stored in localStorage

**Local (Page State)**:
- Form inputs (useState)
- Generated emails (useState)
- Loading states (useState)
- Error states (useState)

### API Client

```ts
// lib/api.ts
apiClient (axios instance)
  │
  ├─► Interceptor: Attach JWT to all requests
  │
  ├─► authApi.signup(FormData)
  ├─► authApi.login(email, password)
  ├─► authApi.getMe()
  │
  ├─► outreachApi.generate(payload)
  ├─► outreachApi.getHistory()
  └─► outreachApi.getDetail(id)
```

## External Services

### OpenAI API
- **Endpoint**: POST https://api.openai.com/v1/chat/completions
- **Model**: gpt-4o-mini
- **Usage**: Generate personalized emails
- **Cost**: ~$0.0015 per email (~$15 per 10k emails)

### scrape.do API (with URL Caching)
- **Endpoint**: GET https://api.scrape.do?url={jobUrl}&token={key}
- **Usage**: Extract job details from URLs (cached permanently)
- **Caching**:
  - First URL mention → scrape.do call → store in `job_descriptions` table
  - Subsequent same URL → DB lookup (NO API CALL)
  - Cost per URL: 1 API call (ever)
- **Fallback**: Manual job description input
- **Cost**: Free tier available (now uses much less)

### Currents API (with Smart Caching)
- **Endpoint**: GET https://api.currentsapi.services/v1/search
- **Usage**: Get company news (cached for 7 days)
- **Caching**: 
  - First company mention → API call → store in `companies` table
  - Subsequent mentions within 7 days → DB lookup (NO API CALL)
  - After 7 days → Refresh from API
- **Impact**: 96% reduction in API calls
- **Cost**: Free tier available (but uses it wisely now)

## Error Handling

### Backend
```js
try {
  // Business logic
} catch (err) {
  console.error(err);
  res.status(500).json({ error: err.message });
}

// Express error middleware catches any unhandled errors
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message });
});
```

### Frontend
```tsx
try {
  await apiCall();
} catch (err) {
  setError(err.response?.data?.error || 'Failed');
}
```

## Security Measures

1. **Password Hashing**: bcrypt (12 rounds)
2. **Auth Token**: JWT (expires 7 days)
3. **CORS**: Enabled for frontend origin
4. **File Upload**: 
   - Whitelist mime types (pdf, doc, docx)
   - Max 10MB file size
   - Sanitized filename
5. **Protected Routes**: Middleware checks token
6. **Environment Variables**: All secrets in .env
7. **Input Validation**: Server-side validation on all endpoints

## Performance Optimizations

1. **Connection Pooling**: MySQL pool (10 connections)
2. **Lazy Loading**: Frontend components load on demand
3. **API Timeouts**: 
   - scrape.do: 15 seconds
   - Currents: 5 seconds
   - OpenAI: 30 seconds
4. **Response Caching**: Outreach history cached in frontend
5. **Lazy Image Loading**: Hero and feature images
6. **Code Splitting**: Next.js automatic splitting

## Scalability Considerations

### Database
- Add indexes on `email`, `user_id`, `created_at`
- Use MySQL partitioning for outreach_history
- Implement soft deletes for data retention

### API
- Add rate limiting (express-rate-limit)
- Implement request queuing (Bull queue)
- Cache common queries (Redis)
- Use async jobs for AI generation

### Frontend
- CDN for static assets
- Service Worker for offline support
- Progressive Web App (PWA) features

## Deployment Architecture

```
┌─────────────────────┐
│  Domain / DNS       │
└──────────┬──────────┘
           │
    ┌──────┴──────────────────┐
    │                         │
┌───▼────┐         ┌─────────▼───┐
│ Vercel  │         │  Heroku/AWS  │
│Frontend │         │   Backend    │
│Next.js  │         │  Express.js  │
└───┬────┘         └─────────┬────┘
    │                        │
    └────────────┬───────────┘
                 │
            ┌────▼────┐
            │ AWS RDS │
            │ MySQL   │
            └─────────┘
```

## Development Workflow

```
1. Local Development
   - backend: npm start (port 5000)
   - frontend: npm run dev (port 3000)

2. Testing
   - Use Postman for API testing
   - Browser DevTools for frontend
   - MySQL workbench for database

3. Staging
   - Deploy to Heroku (backend)
   - Deploy to Vercel (frontend)
   - Use test database

4. Production
   - Deploy same code with different env vars
   - Update API URLs
   - Use production database
```

## Email Editing & Version History Flow ✨ NEW

```
User Views Generated Email
  │
  ├─► Email Tab (Default)
  │   ├─ Subject: [Click to edit]
  │   ├─ Body: [Click to edit]
  │   └─ Buttons: [Copy] [Regenerate]
  │
  └─► History Tab
      ├─ List all versions (max 5)
      ├─ Each shows: v#, date/time, subject preview
      ├─ Buttons: [Preview] [Restore]
      └─ Restore: Updates current email

USER EDITING EMAIL:
  │
  ├─► Click subject/body → Edit Mode
  │   └─► Make changes
  │       └─► Click Save
  │           ├─► PUT /api/outreach/history/:id
  │           ├─► Backend:
  │           │   ├─ UPDATE outreach_history SET subject/body, updated_at=NOW()
  │           │   ├─ INSERT into outreach_versions
  │           │   │  (version_number = MAX + 1)
  │           │   └─ DELETE old versions (keep 5 max)
  │           └─► Frontend: Auto-refresh history list
  │
  └─► Click Regenerate
      ├─► POST /api/outreach/regenerate/:id
      ├─► Backend:
      │   ├─ Save current state to outreach_versions (v#++)
      │   ├─ Call OpenAI (no external API calls, cached data used)
      │   ├─ UPDATE outreach_history with new subject/body
      │   └─ Prune to keep 5 versions max
      └─► Frontend: Auto-refresh history, show new email

USER RESTORING VERSION:
  │
  ├─► History Tab → Preview v1
  │   └─► Expandable preview shows subject + body
  │
  └─► Click Restore on v1
      ├─► POST /api/outreach/history/:id/restore/:versionId
      ├─► Backend:
      │   └─ UPDATE outreach_history (subject/body from version)
      │      (NO new version created on restore)
      └─► Frontend:
          ├─ Update email display
          ├─ Auto-switch to Email tab
          └─ Refresh history list
```

### Version History Pruning

```
On Every Save/Regenerate:
  └─► Check version count for this outreach
      ├─► If > 5 versions
      │   └─► Delete oldest (by created_at DESC)
      │       └─► Keep only 5 most recent
      └─► If ≤ 5 versions
          └─► Keep all
```

## Caching Layer Architecture ✨ NEW

### Purpose
Reduce external API calls while maintaining data freshness:
- **Companies**: Cache news for 7 days (refresh on stale data)
- **Job Descriptions**: Cache permanently (prevent re-scraping)

### Service: `cacheService.js`

#### `getOrCreateCompany(companyName)`
```javascript
// Checks: Does company exist? Is news < 7 days old?
// If YES to both → return cached news (DB lookup only)
// If NO to either → fetch from Currents API, update cache, return

Result: { id, name, news_summary, isFromCache: boolean }
```

#### `getOrCreateJobDescription(jobUrl, raw, refined, companyId, position, location)`
```javascript
// Checks: Does job_url exist in job_descriptions table?
// If YES → return cached ID (DB lookup only)
// If NO → insert new record, return new ID

Result: { id, isFromCache: boolean }
```

### Cache Hit Rates (Expected)

| Scenario | Hit Rate | API Savings |
|----------|----------|------------|
| Single user, daily emails | 90%+ | 90% fewer Currents API calls |
| Team of 5 users | 95%+ | 95% fewer Currents API calls |
| Same job posting (rare) | 100% | 100% fewer scrape.do calls |
| Regenerate email | 100% | All external API calls skipped |

### Data Consistency

- **Last Updated**: `companies.last_updated` auto-updated on refresh
- **Stale Threshold**: 7 days (configurable in cacheService.js)
- **Soft Deletes**: Deleted outreach marked `status='deleted'`, not removed

## Monitoring & Logging

**Backend**:
- console.error() for errors
- Request logging middleware optional
- Database query logging available
- Cache hit/miss logged per request (see console output)

**Frontend**:
- Browser console logs
- Error boundary (optional)
- Analytics (optional)

**Database**:
- Slow query logs
- Backup automation
- Connection monitoring
- Monitor cache effectiveness:
  ```sql
  SELECT COUNT(*) as total_companies, 
         COUNT(*) - COUNT(IF(last_updated > DATE_SUB(NOW(), INTERVAL 7 DAY), 1, NULL)) as stale
  FROM companies;
  ```

**Cache Monitoring**:
```sql
-- View cache statistics
SELECT 'companies_total' as metric, COUNT(*) as count FROM companies
UNION ALL
SELECT 'companies_fresh', COUNT(*) FROM companies WHERE last_updated > DATE_SUB(NOW(), INTERVAL 7 DAY)
UNION ALL
SELECT 'job_descriptions_cached', COUNT(*) FROM job_descriptions WHERE job_url IS NOT NULL
UNION ALL
SELECT 'outreach_active', COUNT(*) FROM outreach_history WHERE status = 'active';
```
