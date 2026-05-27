# ColdReach CRM Workspace — Complete Implementation Plan

**Status:** Ready for Implementation  
**Budget:** $500  
**Timeline:** ~80-100 hours (8-10 days at 10 hrs/day)  
**Last Updated:** May 26, 2026

---

## Executive Summary

Rebuild the flat outreach history into a 3-level CRM workspace:
- **Level 1:** Company Grid (dashboard/history)
- **Level 2:** Job Opportunities per Company (dashboard/history/company/[id])
- **Level 3:** Full Outreach Workspace per Job (dashboard/history/company/[id]/job/[jobId])

Features: Company aggregation, recruiter tracking at job level, beautiful timeline, premium SaaS UI.

---

## Architecture Decision: Job-Level Recruiter Tracking ✓

**Decision:** Recruiters linked to Job Opportunities (job_descriptions), NOT per outreach.

Benefits:
- Clean data model (one recruiter contact per job)
- Can add recruiters before sending emails
- "Last contacted" derived from gmail_threads matches
- Matches Attio/Linear CRM patterns

---

## Phase 1: Database Migration

### File: `backend/migrations/add_crm_tables.sql`

```sql
-- Recruiter contacts (user_id + company_id scoped)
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
  FOREIGN KEY (user_id)    REFERENCES users(id)     ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  INDEX idx_rec_user_id    (user_id),
  INDEX idx_rec_company_id (company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Job ↔ Recruiter link (job-level tracking)
CREATE TABLE IF NOT EXISTS job_recruiters (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  job_description_id INT NOT NULL,
  recruiter_id       INT NOT NULL,
  user_id            INT NOT NULL,
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_job_recruiter (job_description_id, recruiter_id),
  FOREIGN KEY (job_description_id) REFERENCES job_descriptions(id) ON DELETE CASCADE,
  FOREIGN KEY (recruiter_id)       REFERENCES recruiters(id)       ON DELETE CASCADE,
  FOREIGN KEY (user_id)            REFERENCES users(id)            ON DELETE CASCADE,
  INDEX idx_jr_job_id (job_description_id),
  INDEX idx_jr_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Immutable timeline events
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
  INDEX idx_oe_outreach_id (outreach_id),
  INDEX idx_oe_created_at  (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Update: `backend/init-db.js`
Include the new migration file in the initialization sequence.

### Backfill Script: `backend/scripts/backfill_events.js`
One-time script to populate outreach_events from existing data (generated, sent).

---

## Phase 2: Backend API

### New Controllers

#### `backend/controllers/companyController.js`
- `getCompanies()` — all companies with stats (job_count, recruiter_count, outreach_count, last_activity)
- `getCompany(id)` — single company (for breadcrumbs)
- `getCompanyJobs(id)` — all jobs for a company with stats
- `getJobWorkspace(companyId, jobId)` — single endpoint returning job detail + outreaches + recruiters + events

#### `backend/controllers/recruiterController.js`
- `listRecruiters(companyId, excludeJobId?)` — list by company, optional exclusion
- `createRecruiter()` — add new recruiter
- `updateRecruiter()` — edit recruiter
- `deleteRecruiter()` — delete (cascades job_recruiters)
- `linkRecruiter(jobDescriptionId, recruiterId)` — link to job
- `unlinkRecruiter(jobDescriptionId, recruiterId)` — unlink from job

### New Routes

#### `backend/routes/companyRoutes.js`
```
GET  /api/companies
GET  /api/companies/:id
GET  /api/companies/:id/jobs
GET  /api/companies/:id/jobs/:jobId/workspace
```

#### `backend/routes/recruiterRoutes.js`
```
GET  /api/recruiters?companyId=:id[&excludeJobId=:jid]
POST /api/recruiters
PUT  /api/recruiters/:id
DELETE /api/recruiters/:id
POST /api/recruiters/link              (body: {jobDescriptionId, recruiterId})
DELETE /api/recruiters/unlink           (body: {jobDescriptionId, recruiterId})
```

### Modified Controllers

#### `backend/controllers/outreachController.js`
Instrument 4 existing functions with event inserts:
1. `generateOutreach()` — insert `generated` event after v1 seed
2. `updateOutreach()` — insert `edited` event after version insert
3. `regenerateOutreach()` — insert `regenerated` event after OpenAI success
4. `restoreVersion()` — insert `version_restored` event after UPDATE

Add new handler:
- `getOutreachEvents(id)` — `GET /api/outreach/history/:id/events`

#### `backend/controllers/gmailController.js`
After successful send, if `outreachId` provided:
- Insert `sent` event with metadata `{recipient_email, gmail_thread_id}`

### Modified Files

- `backend/server.js` — register companyRoutes + recruiterRoutes
- `backend/routes/outreachRoutes.js` — add events endpoint
- `backend/init-db.js` — include migration

---

## Phase 3: Frontend Shared Components

### New Directory: `frontend/components/crm/`

**Utility Components:**
- `InitialsAvatar.tsx` — deterministic color-coded avatar (sm/md/lg)
- `StatBadge.tsx` — small stat pill (icon + count)
- `SearchFilterBar.tsx` — search + sort + view toggle

**Card Components:**
- `CompanyCard.tsx` — animated card with hover lift
- `JobCard.tsx` — job opportunity card
- `RecruiterCard.tsx` — recruiter contact card + last-contacted date

**Modal & Timeline:**
- `RecruiterModal.tsx` — add/edit recruiter form
- `LinkRecruiterModal.tsx` — searchable list of existing recruiters
- `OutreachTimeline.tsx` — vertical timeline container
- `TimelineEvent.tsx` — single event row with icon + metadata

### Updated: `frontend/lib/api.ts`

Add:
```ts
companyApi = {
  getAll: () => apiClient.get('/api/companies'),
  getById: (id) => apiClient.get(`/api/companies/${id}`),
  getJobs: (id) => apiClient.get(`/api/companies/${id}/jobs`),
  getJobWorkspace: (companyId, jobId) =>
    apiClient.get(`/api/companies/${companyId}/jobs/${jobId}/workspace`),
}

recruiterApi = {
  list: (companyId, excludeJobId?) =>
    apiClient.get('/api/recruiters', { params: { companyId, excludeJobId } }),
  create: (data) => apiClient.post('/api/recruiters', data),
  update: (id, data) => apiClient.put(`/api/recruiters/${id}`, data),
  delete: (id) => apiClient.delete(`/api/recruiters/${id}`),
  link: (data) => apiClient.post('/api/recruiters/link', data),
  unlink: (data) => apiClient.delete('/api/recruiters/unlink', { data }),
}

// Extend outreachApi:
outreachApi.getEvents = (id) => apiClient.get(`/api/outreach/history/${id}/events`)
```

---

## Phase 4: Frontend Pages

### Level 1: `frontend/app/dashboard/history/page.tsx` (Redesign)

**Current:** Flat table  
**New:** Company Grid with search + sort + grid/list toggle

**State:**
```ts
companies: CompanyStats[]
search: string
sort: 'lastActivity' | 'outreachCount' | 'recruiterCount' | 'name'
view: 'grid' | 'list'
loading: boolean
```

**Layout:**
- PageHeader: "Outreach Pipeline" + "Generate New" button
- SearchFilterBar
- motion.div stagger container → CompanyCard × N
- Each card links to Level 2

### Level 2: `frontend/app/dashboard/history/company/[id]/page.tsx` (New)

**State:**
```ts
company: { id, name }
jobs: JobStats[]
search: string
sort: 'lastActivity' | 'outreachCount'
loading: boolean
```

**Layout:**
- BreadcrumbNav
- CompanyHeader (large avatar + stats + "Generate" button)
- SearchFilterBar
- motion.div stagger container → JobCard × N
- Each card links to Level 3

### Level 3: `frontend/app/dashboard/history/company/[id]/job/[jobId]/page.tsx` (New)

**Single API call:** `companyApi.getJobWorkspace(id, jobId)` returns all data

**Layout:**
```
┌─ BreadcrumbNav ─────────────────────────┐
├─ Section 1: Job Overview ───────────────┤
│ - Avatar + position + location + URL    │
│ - Expandable JD (Refined | Raw tabs)    │
├─ Section 2: Recruiters Contacted ───────┤
│ - "Add Recruiter" + "Link Existing"     │
│ - RecruiterCard × N (avatar, email,     │
│   linkedin, last-contacted, actions)    │
│ - RecruiterModal (add/edit overlay)     │
├─ Section 3: Outreach Timeline ──────────┤
│ - Vertical timeline with events         │
│ - generated, edited, regenerated,       │
│   sent, version_restored                │
├─ Section 4: Outreach Records ───────────┤
│ - OutreachMiniCard × N                  │
│ - Subject + date + "Open" link          │
└─────────────────────────────────────────┘
```

### Updated: `frontend/components/DashboardNavbar.tsx`

Replace static map with pattern matching for dynamic titles:
```ts
function getPageTitle(pathname: string): string {
  if (/\/dashboard\/history\/company\/\d+\/job\/\d+/.test(pathname)) 
    return 'Job Workspace';
  if (/\/dashboard\/history\/company\/\d+/.test(pathname)) 
    return 'Company Workspace';
  return staticTitles[pathname] ?? 'Dashboard';
}
```

---

## Implementation Sequence

### Phase 1 (Database) — 1-2 hours
1. Create `add_crm_tables.sql` migration
2. Update `init-db.js` to include migration
3. Run `npm run init-db` to verify schema

### Phase 2 (Backend API) — 25-30 hours
1. Create companyController.js + companyRoutes.js
2. Create recruiterController.js + recruiterRoutes.js
3. Register routes in server.js
4. Instrument outreachController.js with event inserts (4 functions)
5. Add gmailController.js send event insert
6. Add getOutreachEvents to outreachRoutes.js
7. Test all endpoints with Postman

### Phase 3 (Shared Frontend) — 20-25 hours
1. Build InitialsAvatar, StatBadge, SearchFilterBar
2. Build CompanyCard, JobCard, RecruiterCard
3. Build RecruiterModal, LinkRecruiterModal
4. Build OutreachTimeline + TimelineEvent
5. Add APIs to lib/api.ts
6. Test components in Storybook or standalone

### Phase 4 (Pages) — 30-35 hours
1. Redesign dashboard/history/page.tsx (Level 1)
2. Build company/[id]/page.tsx (Level 2)
3. Build company/[id]/job/[jobId]/page.tsx (Level 3)
4. Update DashboardNavbar.tsx
5. Integration testing (full end-to-end flow)
6. Polish animations and UX refinements

### Phase 5 (Backfill & Deploy) — 5-10 hours
1. Create backfill_events.js script
2. Run backfill to populate existing data
3. Final QA and testing
4. Documentation

---

## File Changes Summary

### New Backend Files (5)
```
backend/migrations/add_crm_tables.sql
backend/controllers/companyController.js
backend/controllers/recruiterController.js
backend/routes/companyRoutes.js
backend/routes/recruiterRoutes.js
backend/scripts/backfill_events.js
```

### Modified Backend Files (5)
```
backend/server.js
backend/init-db.js
backend/routes/outreachRoutes.js
backend/controllers/outreachController.js
backend/controllers/gmailController.js
```

### New Frontend Files (12)
```
frontend/app/dashboard/history/company/[id]/page.tsx
frontend/app/dashboard/history/company/[id]/job/[jobId]/page.tsx
frontend/components/crm/InitialsAvatar.tsx
frontend/components/crm/StatBadge.tsx
frontend/components/crm/SearchFilterBar.tsx
frontend/components/crm/CompanyCard.tsx
frontend/components/crm/JobCard.tsx
frontend/components/crm/RecruiterCard.tsx
frontend/components/crm/RecruiterModal.tsx
frontend/components/crm/LinkRecruiterModal.tsx
frontend/components/crm/OutreachTimeline.tsx
frontend/components/crm/TimelineEvent.tsx
```

### Modified Frontend Files (3)
```
frontend/app/dashboard/history/page.tsx (full redesign)
frontend/lib/api.ts
frontend/components/DashboardNavbar.tsx
```

---

## Verification Checklist

- [ ] Migration runs successfully: `npm run init-db`
- [ ] 3 new tables created (recruiters, job_recruiters, outreach_events)
- [ ] Backfill script populates events from existing data
- [ ] `GET /api/companies` returns company list with correct stats
- [ ] `GET /api/companies/:id/jobs` returns job list
- [ ] `GET /api/companies/:id/jobs/:jobId/workspace` returns full workspace data
- [ ] Add recruiter via API: `POST /api/recruiters`
- [ ] Link recruiter to job: `POST /api/recruiters/link`
- [ ] Level 1 page loads with company grid
- [ ] Level 2 page loads with job cards
- [ ] Level 3 page loads with full workspace (JD, recruiters, timeline)
- [ ] Add recruiter from UI (modal) — appears in recruiter section
- [ ] Edit email → new event in timeline
- [ ] Send email via Gmail → `sent` event appears in timeline
- [ ] Timeline displays all events in chronological order
- [ ] Animations smooth and consistent with existing codebase
- [ ] Responsive design on mobile/tablet/desktop
- [ ] Existing URLs still work: `/dashboard/history`, `/dashboard/generate?id=X`

---

## Key Design Notes

**1. InitialsAvatar Color Hash**
```ts
const COLORS = ['bg-blue-500','bg-violet-500','bg-emerald-500','bg-amber-500',
                 'bg-rose-500','bg-cyan-500','bg-indigo-500','bg-orange-500'];
const hash = (name) => [...name].reduce((a,c) => a + c.charCodeAt(0), 0);
// color: COLORS[hash(name) % COLORS.length]
// initials: name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase()
```

**2. framer-motion Patterns**
- Container stagger: `staggerChildren: 0.05`, each item: `duration: 0.3`
- Card hover: `whileHover={{ y: -2 }}`
- Timeline: stagger `0.04`, slide in from left
- Modal: scale + opacity with `AnimatePresence`

**3. Performance**
- Single endpoint per page (`getJobWorkspace` bundles all data)
- Lazy load components on route change
- No Apollo/GraphQL needed (simple REST sufficient)

**4. UX Consistency**
- Breadcrumb nav on every nested page
- "Back" link for easy navigation
- Loading states on all async operations
- Empty states with CTA links

---

## Ready to Implement ✓

The plan is complete, detailed, and ready for execution. Start with Phase 1 (database), then proceed sequentially through Phases 2-5.

**Total Estimated Time:** 80-100 hours  
**Recommended Pace:** 10-15 hours/day for 6-10 days

Good luck! 🚀
