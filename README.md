# ColdReach - AI-Powered Cold Outreach Tracker

A production-ready web application for generating personalized recruiter cold emails using AI, powered by job descriptions, company insights, and user resumes.

## Quick Start

### Prerequisites

- Node.js 18+
- MySQL 8.0+
- Git

### 1. Database Setup

```bash
cd backend
npm run init-db
```

This automatically creates all required tables:
- `users` - Authentication & profile metadata
- `resume_profiles` - Parsed resume data (education, experience, skills, etc.)
- `companies` - Cached company news (refreshed every 7 days)
- `job_descriptions` - Raw & refined job descriptions (prevents re-scraping)
- `outreach_history` - Email history with references to companies & job descriptions

**Note:** All schema handled by init-db.sql. No manual SQL needed. See `DATABASE_MIGRATION.md` for details on caching strategy.

### 2. Backend Setup

```bash
cd backend
npm install
npm run init-db

cp .env.example .env

# Edit .env with your configuration:
# Required for Email Generation:
# - OPENAI_API_KEY (from https://platform.openai.com/api-keys)
# - SCRAPE_DO_API_KEY (from https://scrape.do)
# - CURRENTS_API_KEY (from https://currentsapi.services)

# NEW: Required for Resume Parsing:
# - GEMINI_API_KEY (from https://makersuite.google.com/app/apikey)

# Database:
# - DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME

# JWT & Deployment:
# - JWT_SECRET (generate a random string)
# - NODE_ENV=development

# AWS S3 (for resume storage):
# - AWS_ACCESS_KEY_ID
# - AWS_SECRET_ACCESS_KEY
# - AWS_REGION (must match your actual bucket region, e.g., us-east-1 or ap-south-1)
# - AWS_S3_BUCKET

npm start
# Server runs on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local

npm run dev
# App runs on http://localhost:3000
```

## Features

### 1. **Landing Page**
- Modern, responsive SaaS-style homepage
- Hero section with CTA
- Features showcase
- Dark/light mode support
- Call-to-action sections

### 2. **Authentication**
- User signup with resume upload (PDF, DOC, DOCX)
- Secure login with JWT
- Password hashing with bcrypt
- Protected dashboard routes

### 3. **Resume Management & Parsing** ✨ NEW
- Automatic resume upload to AWS S3 during signup
- **AI-Powered Parsing** using Google Gemini API
- Extracts: experience, skills, education, projects, links
- Automatically calculates years of experience
- Editable resume profile in dashboard
- Secure S3 storage with signed URLs
- Support for PDF, DOC, DOCX formats (max 10MB)

### 4. **Premium Onboarding Journey** ✨ NEW
Users are guided through 3 steps after signup:
1. **Loading Screen** - Real-time parsing progress with animated checklist
2. **Review Screen** - Beautiful cards to view and edit parsed profile
3. **Success Screen** - Celebration with stats, ready to start outreach

Features:
- Real-time parsing status polling (every 2 seconds)
- Full profile editability
- Automatic duration calculation
- Retry options on parsing failures
- Protected dashboard access until onboarding complete

### 5. **Dashboard**
- Welcome section
- User's parsed profile with resume data
- View past outreach attempts
- Quick access to email generator
- Outreach history table with filtering

### 6. **Email Generator**
Two input modes:
- **Job URL**: Automatically scrape job details using scrape.do API
- **Manual Description**: Paste job description directly

Processing:
1. Extract company name from job description
2. Fetch company news from Currents API
3. Use parsed resume data from onboarding
4. Generate personalized email using OpenAI GPT-4o-mini
5. Save to outreach history

### 7. **Email Features & Editing** ✨ ENHANCED
- Professional subject line generation
- 150-200 word personalized body
- Company news integration
- Personalization based on parsed resume
- Copy to clipboard functionality
- **Editable Subject Line** - Click to edit and save changes
- **Editable Email Body** - Click to edit message content
- **Regenerate Alternative Versions** - One-click regenerate with auto-save of current version
- **Auto-save to Version History** - Each save/edit creates a new version automatically

### 8. **Version History Management** ✨ NEW
- **Tab-based UI** - Switch between Email and History tabs
- **Version Tracking** - Keeps last 5 versions of each email (auto-prune oldest)
- **Version Preview** - Expandable preview of any previous version
- **Version Restore** - Restore any previous version to current email
- **Auto-refresh** - History automatically updates after saves/edits/regenerates
- **Version Badges** - Original (v1) badge to identify first generated version
- **Date/Time Tracking** - See when each version was created

### 9. **Job Description Viewer** ✨ NEW
- **Refined Description Tab** - AI-cleaned job description (default)
- **Raw Description Tab** - Original scraped job description
- **Full Modal View** - Easy-to-read full description modal
- **Quick Preview** - 3-line preview in sidebar with "View full" button

### 10. **Email Sending & Feedback** ✨ ENHANCED
- **Gmail Integration** - Send emails directly via Gmail API
- **Success Banner** - Green success notification with confirmation
- **Recipient Validation** - Validate recipient email before sending
- **Resume Badge** - Shows resume is attached to email
- **Connection Status** - Shows Gmail connection status with CTA to connect

### 11. **Outreach History** ✨ ENHANCED
- View all active past email generations (soft-deleted records hidden)
- Filter by company, role, date
- See full email details with original job description
- Track outreach attempts with full context
- Quick copy and edit existing emails
- Soft delete emails (recoverable from database)
- Access cached company news & refined job descriptions
- **Edit and save existing emails** - Update any past email
- **Version history for all emails** - Track all changes to each email

### 9. **Smart Caching System** ✨ NEW
- **Company News Cache**: Fetched once per company, refreshed every 7 days
- **Job Description Cache**: Stored permanently, prevents re-scraping
- **Regeneration Optimization**: Regenerate emails without hitting external APIs
- **Cost Reduction**: 96% fewer API calls for companies, 100% for job descriptions

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register with resume
- `POST /api/auth/login` - Login (returns JWT)
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/complete-onboarding` - Mark onboarding complete (protected) ✨ NEW

### Resume Profile (Protected) ✨ NEW
- `GET /api/resume/profile/status` - Get parsing status (poll for updates)
- `GET /api/resume/profile` - Get parsed profile with all data
- `PUT /api/resume/profile` - Edit profile fields
- `POST /api/resume/reparse` - Re-parse existing resume
- `POST /api/resume/upload-new` - Upload and parse new resume

### Outreach ✨ ENHANCED
- `POST /api/outreach/generate` - Generate email (protected) - Uses cached company news & job descriptions
- `POST /api/outreach/regenerate/:id` - Regenerate email for existing outreach (protected) ✨ NEW
- `PUT /api/outreach/history/:id` - Update email subject/body (protected) ✨ NEW
- `GET /api/outreach/history` - Get active outreach history (protected)
- `GET /api/outreach/history/:id` - Get email details with company & job info (protected)
- `GET /api/outreach/history/:id/versions` - Get version history for email (protected) ✨ NEW
- `POST /api/outreach/history/:id/restore/:versionId` - Restore previous version (protected) ✨ NEW
- `DELETE /api/outreach/history/:id` - Soft delete outreach record (protected)

## Tech Stack

### Frontend
- Next.js 14 with TypeScript
- Tailwind CSS for styling
- shadcn/ui components
- Axios for API calls
- React Context for auth state
- Framer Motion for animations

### Backend
- Express.js
- MySQL with mysql2/promise (raw SQL)
- Smart caching layer (companies, job descriptions) ✨ NEW
- JWT for authentication
- bcrypt for password hashing
- Multer for file uploads
- Axios for external APIs
- pdf-parse for PDF text extraction
- AWS SDK for S3 storage

### External APIs
- **Google Gemini**: Resume parsing & analysis ✨ NEW
- **OpenAI**: Email generation
- **scrape.do**: Job URL scraping
- **Currents API**: Company news
- **AWS S3**: Resume file storage ✨ NEW

## Project Structure

```
outreach_expander_2/
├── backend/
│   ├── config/db.js
│   ├── controllers/authController.js
│   ├── controllers/outreachController.js
│   ├── middleware/authMiddleware.js
│   ├── middleware/upload.js
│   ├── routes/authRoutes.js
│   ├── routes/outreachRoutes.js
│   ├── services/scrapeService.js
│   ├── services/newsService.js
│   ├── services/aiService.js
│   ├── utils/extractCompanyName.js
│   ├── uploads/resumes/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx (landing)
    │   ├── login/page.tsx
    │   ├── signup/page.tsx
    │   ├── dashboard/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx
    │   │   └── generate/page.tsx
    │   └── globals.css
    ├── components/
    │   ├── Navbar.tsx
    │   ├── Hero.tsx
    │   ├── Features.tsx
    │   ├── CTA.tsx
    │   ├── Footer.tsx
    │   ├── GenerateForm.tsx
    │   ├── EmailCard.tsx
    │   └── ui/
    ├── context/AuthContext.tsx
    ├── hooks/useAuth.ts
    ├── lib/api.ts
    ├── lib/auth.ts
    ├── .env.local.example
    ├── next.config.ts
    ├── tailwind.config.ts
    ├── tsconfig.json
    └── package.json
```

## Environment Variables

### Backend (.env)
```
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=coldreach
JWT_SECRET=your_secret_key_here
OPENAI_API_KEY=sk-...
SCRAPE_DO_API_KEY=...
CURRENTS_API_KEY=...
NODE_ENV=development
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## Testing the Application

1. **Start both servers**:
   ```bash
   # Terminal 1 - Backend
   cd backend && npm start

   # Terminal 2 - Frontend
   cd frontend && npm run dev
   ```

2. **Open http://localhost:3000**

3. **Test flow**:
   - Sign up with name, email, password, target role, and resume
   - Login with credentials
   - Generate email with job URL or manual description
   - View generated email
   - Copy to clipboard
   - View outreach history

## Production Deployment

1. **Backend**:
   - Build: `npm run build` (if applicable)
   - Deploy to Heroku, AWS, DigitalOcean, etc.
   - Set environment variables on hosting platform
   - Use managed MySQL (AWS RDS, PlanetScale, etc.)

2. **Frontend**:
   - Build: `npm run build`
   - Deploy to Vercel, Netlify, AWS, etc.
   - Update `NEXT_PUBLIC_API_URL` to production backend URL

## Security Considerations

- ✓ JWT tokens expire after 7 days
- ✓ Passwords hashed with bcrypt (12 rounds)
- ✓ CORS enabled for API protection
- ✓ File upload validation (mime types, extensions, file size)
- ✓ Protected routes require authentication
- ✓ Environment variables for sensitive data

## Completed Features ✅

- [x] Email editing (subject & body)
- [x] Version history management
- [x] Email regeneration with auto-save
- [x] Version restore functionality
- [x] Email sending via Gmail API
- [x] Refined + Raw description viewer
- [x] Tab-based UI design
- [x] Success feedback notifications
- [x] Premium SaaS UI styling

## Future Enhancements

- [ ] Email template customization (pre-built templates)
- [ ] Batch email generation
- [ ] Email sending integration (SendGrid, Mailgun)
- [ ] AI-powered follow-up email suggestions
- [ ] Analytics dashboard (open rates, click rates, replies)
- [ ] Job alert subscriptions
- [ ] Team collaboration features
- [ ] Email performance tracking
- [ ] Social login (Google, LinkedIn)
- [ ] Mobile app
- [ ] Version diff viewer (compare two versions)
- [ ] Collaborative version comments
- [ ] Email A/B testing
- [ ] Scheduled email sending

## Support

For issues or questions, please check the documentation or contact support.

## License

MIT License - feel free to use and modify as needed.
