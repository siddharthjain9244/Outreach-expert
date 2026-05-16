# ColdReach - S3 Resume Integration Guide

Complete guide for the newly integrated S3-based resume storage system.

## Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Setup Instructions](#setup-instructions)
4. [API Endpoints](#api-endpoints)
5. [Frontend Usage](#frontend-usage)
6. [Testing Guide](#testing-guide)
7. [Troubleshooting](#troubleshooting)

## Overview

The resume management system has been upgraded to use AWS S3 for secure cloud storage instead of local disk storage. This provides:

- ✅ Scalable cloud storage
- ✅ Automatic cleanup of old resumes
- ✅ Secure temporary download links with 1-hour expiry
- ✅ User-friendly upload/download interface
- ✅ Public profile sharing (view other users' resumes)
- ✅ Better data organization

## Architecture

```
User (Frontend)
    ↓
[Upload Resume UI]
    ↓
Frontend: resumeApi.upload(file)
    ↓
Backend: POST /api/resume/upload
    ↓
S3Service: uploadResume()
    ↓
AWS S3 Bucket
    └─ resumes/
       ├─ 1/resume-1234567890.pdf
       ├─ 2/resume-1234567890.docx
       └─ 3/resume-1234567890.doc
    ↓
Database: UPDATE users SET resume_path = 's3_url'
    ↓
Frontend: Display resume with download button
```

## Setup Instructions

### Backend Setup

#### 1. AWS S3 Configuration

**Create S3 Bucket:**
1. Go to AWS Console → S3
2. Create new bucket: `coldreach-resumes` (or custom name)
3. Block public access (keep private)
4. Note the bucket name

**Create IAM User:**
1. Go to AWS Console → IAM
2. Create new user: `coldreach-app`
3. Attach inline policy:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "s3:PutObject",
           "s3:GetObject",
           "s3:DeleteObject"
         ],
         "Resource": "arn:aws:s3:::coldreach-resumes/*"
       }
     ]
   }
   ```
4. Generate access keys
5. Copy **Access Key ID** and **Secret Access Key**

#### 2. Backend Environment Variables

Update `.env` file:

```env
# Existing variables...
PORT=5000
DB_HOST=your-db-host
DB_PORT=3306
DB_USER=your-db-user
DB_PASSWORD=your-db-password
DB_NAME=coldreach
JWT_SECRET=your-jwt-secret

# New AWS S3 Variables
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=coldreach-resumes
```

#### 3. Install Dependencies

Already done, but for reference:
```bash
cd backend
npm install aws-sdk
```

#### 4. Verify Backend Files

Check these files exist:
- ✅ `services/s3Service.js` - S3 operations
- ✅ `middleware/uploadToS3.js` - Multer memory storage
- ✅ `controllers/resumeController.js` - Resume endpoints
- ✅ `routes/resumeRoutes.js` - Resume routes
- ✅ Updated `controllers/authController.js` - S3 signup
- ✅ Updated `routes/authRoutes.js` - S3 upload middleware
- ✅ Updated `server.js` - Resume routes included

### Frontend Setup

#### 1. Environment Variables

Update `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

(Already configured, no changes needed)

#### 2. Verify Frontend Files

Check these files exist:
- ✅ `lib/api.ts` - Added resumeApi methods
- ✅ `components/ResumeCard.tsx` - Resume management component
- ✅ `app/dashboard/page.tsx` - Updated with resume section
- ✅ `app/profile/[userId]/page.tsx` - Public profile page
- ✅ Updated `context/AuthContext.tsx` - User interface extended

#### 3. Install Dependencies

Already done, but for reference:
```bash
cd frontend
npm install
```

## API Endpoints

### Authentication Endpoints

#### POST `/api/auth/signup`
Upload resume during signup (S3)

**Request:**
```
POST /api/auth/signup
Content-Type: multipart/form-data

Form Data:
- name: string
- email: string
- password: string
- confirmPassword: string
- targetRole: string
- resume: file (PDF, DOC, DOCX, max 10MB)
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "message": "Signup successful",
  "userId": 123
}
```

**Response (400):**
```json
{
  "error": "Only PDF, DOC, and DOCX files are allowed"
}
```

---

### Resume Endpoints

#### POST `/api/resume/upload`
Upload or replace user's resume

**Auth:** Required (Bearer token)

**Request:**
```
POST /api/resume/upload
Authorization: Bearer {token}
Content-Type: multipart/form-data

Form Data:
- resume: file (PDF, DOC, DOCX, max 10MB)
```

**Response (200):**
```json
{
  "message": "Resume uploaded successfully",
  "resumeUrl": "https://s3.amazonaws.com/coldreach-resumes/resumes/123/resume-1234567890.pdf"
}
```

---

#### GET `/api/resume/my-resume`
Get current user's resume with signed URL

**Auth:** Required (Bearer token)

**Request:**
```
GET /api/resume/my-resume
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "user": {
    "id": 123,
    "name": "John Doe",
    "email": "john@example.com",
    "targetRole": "Senior Engineer",
    "resumeUrl": "https://s3.amazonaws.com/coldreach-resumes/resumes/123/resume-1234567890.pdf",
    "signedUrl": "https://s3.amazonaws.com/coldreach-resumes/resumes/123/resume-1234567890.pdf?X-Amz-Signature=..."
  }
}
```

---

#### GET `/api/resume/view/:userId`
View another user's resume (public)

**Auth:** Not required

**Request:**
```
GET /api/resume/view/456
```

**Response (200):**
```json
{
  "user": {
    "id": 456,
    "name": "Jane Smith",
    "targetRole": "Product Manager",
    "resumeUrl": "https://s3.amazonaws.com/coldreach-resumes/resumes/456/resume-1234567890.docx",
    "signedUrl": "https://s3.amazonaws.com/coldreach-resumes/resumes/456/resume-1234567890.docx?X-Amz-Signature=..."
  }
}
```

---

#### DELETE `/api/resume/delete`
Delete user's resume

**Auth:** Required (Bearer token)

**Request:**
```
DELETE /api/resume/delete
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "message": "Resume deleted successfully"
}
```

---

## Frontend Usage

### Component: ResumeCard

Display and manage user's resume.

```tsx
<ResumeCard
  resumeUrl={user.resumeUrl}
  signedUrl={user.signedUrl}
  onResumeUpdated={() => refreshUserData()}
/>
```

### Page: Dashboard

Resume section automatically displays on dashboard with:
- Upload prompt if no resume
- Resume status with download/replace/delete buttons
- Error handling and loading states

### Page: Public Profile

Share user profile URL: `/profile/[userId]`

Shows:
- User profile with name and target role
- Resume availability
- Download button

### API Methods

```ts
// Upload new resume
const response = await resumeApi.upload(file);

// Get current user's resume
const { data } = await resumeApi.getMyResume();

// View another user's resume
const { data } = await resumeApi.viewResume(userId);

// Delete current user's resume
await resumeApi.deleteResume();
```

## Testing Guide

### 1. Local Testing Setup

```bash
# Terminal 1 - Backend
cd backend
npm start
# Should show: Server running on port 5000

# Terminal 2 - Frontend
cd frontend
npm run dev
# Should show: ready - started server on 0.0.0.0:3000
```

### 2. Test Signup with Resume

1. Navigate to http://localhost:3000
2. Click "Sign Up"
3. Fill form:
   - Name: "Test User"
   - Email: "test@example.com"
   - Password: "password123"
   - Target Role: "Senior Engineer"
   - Resume: Select any PDF/DOC/DOCX file
4. Click "Create Account"
5. Should be redirected to dashboard
6. Check database: `SELECT * FROM users WHERE email = 'test@example.com'`
7. Should see S3 URL in `resume_path` column

### 3. Test Dashboard Resume Section

1. On dashboard, look for "📄 Your Resume" section
2. Should show resume status with download button
3. Click "Download" - should open signed URL
4. Try "Replace" - upload different file
5. Old file should be deleted from S3
6. Try "Delete" - confirm deletion
7. Resume card shows empty state

### 4. Test Public Profile

1. Note userId from dashboard or database
2. Navigate to http://localhost:3000/profile/1
3. Should see profile with name, role, resume
4. Click "Download Resume"
5. Should download the file

### 5. Test Login and Resume Persistence

1. Logout from dashboard
2. Go to login page
3. Login with credentials
4. Dashboard should load
5. Resume should be displayed
6. Download link should work

## Troubleshooting

### Issue: "AWS_ACCESS_KEY_ID is not defined"

**Solution:**
1. Check `.env` file has all AWS variables
2. Restart backend: `npm start`
3. Verify credentials are correct in AWS console

### Issue: "Access Denied" when uploading

**Solution:**
1. Verify IAM user has S3 permissions
2. Check bucket name is correct
3. Ensure IAM policy includes `s3:PutObject`
4. Check AWS credentials are for correct IAM user

### Issue: Resume not appearing on dashboard

**Solution:**
1. Check browser console for errors
2. Check network tab - verify API calls
3. Check JWT token in localStorage: `localStorage.getItem('coldreach_token')`
4. Check backend logs for API errors
5. Verify database has resume_path value

### Issue: Download link not working

**Solution:**
1. Signed URL might have expired (1 hour)
2. Try refreshing dashboard to get new signed URL
3. Verify AWS credentials have `s3:GetObject` permission
4. Check bucket name and region

### Issue: "Only PDF, DOC, and DOCX files allowed"

**Solution:**
1. Ensure file has correct extension
2. Check file MIME type
3. Try uploading from file manager, not browser history

### Issue: Public profile page not loading

**Solution:**
1. Verify correct userId in URL
2. Check user exists: `SELECT * FROM users WHERE id = X`
3. Check user has uploaded resume
4. Check browser console for errors

## Database Schema

### Users Table

New field for S3 storage:
```sql
ALTER TABLE users 
MODIFY COLUMN resume_path VARCHAR(500);
```

Now stores S3 URL instead of local path:
```
resume_path: https://s3.amazonaws.com/coldreach-resumes/resumes/123/resume-1234567890.pdf
```

## S3 Directory Structure

Resumes are organized by userId:
```
s3://coldreach-resumes/
└── resumes/
    ├── 1/
    │   └── resume-1609459200000.pdf
    ├── 2/
    │   └── resume-1609459300000.docx
    └── 3/
        └── resume-1609459400000.doc
```

Naming: `{filename}-{timestamp}.{ext}`

## Security Considerations

1. **S3 Bucket:** Keep private, no public access
2. **Signed URLs:** Expire after 1 hour
3. **IAM Permissions:** Minimal required (Put, Get, Delete)
4. **User Isolation:** Can only upload/delete own resume
5. **File Validation:** Type and size checked on frontend + backend
6. **JWT Authentication:** Required for protected endpoints

## Production Deployment

### Environment Variables
Set these on your hosting platform:
- `AWS_ACCESS_KEY_ID` - IAM user access key
- `AWS_SECRET_ACCESS_KEY` - IAM user secret key
- `AWS_REGION` - e.g., `us-east-1`
- `AWS_S3_BUCKET` - bucket name

### S3 Bucket Permissions
Ensure IAM user has:
- `s3:PutObject` - Upload resumes
- `s3:GetObject` - Download/view resumes
- `s3:DeleteObject` - Delete old resumes

### Frontend Deployment
Update `NEXT_PUBLIC_API_URL` to production backend URL.

## Monitoring & Logging

### Backend Logs
```js
// Upload success
console.log('Resume uploaded:', result.Location);

// Upload error
console.error('S3 upload failed:', err.message);
```

### Frontend Logs
Check browser console for:
- API response status
- Error messages
- Signed URL generation
- Component lifecycle logs

### CloudWatch (Optional)
Enable AWS CloudWatch to monitor:
- S3 request metrics
- Upload/download counts
- Error rates

## Performance Tips

1. **File Size:** Keep resumes under 5MB for faster uploads
2. **Network:** Use browser DevTools to monitor upload time
3. **Signed URLs:** Cache locally to reduce API calls
4. **Database:** Index `user_id` in outreach_history

## Future Enhancements

- [ ] Multiple resume versions per user
- [ ] Resume preview (PDF viewer)
- [ ] Drag-and-drop upload
- [ ] Resume analytics
- [ ] Resume quality feedback
- [ ] LinkedIn resume import
- [ ] Resume versioning/history

## Support Files

- `backend/RESUME_FEATURE.md` - Backend API documentation
- `frontend/RESUME_FEATURE_FRONTEND.md` - Frontend components guide
- `README.md` - Main project documentation
- `ARCHITECTURE.md` - System design

---

**Status:** ✅ Integration Complete

Both backend and frontend are fully integrated with S3 resume storage. Ready for:
- Local development
- Staging deployment
- Production deployment (with AWS setup)

For questions, refer to the specific documentation files or check the code comments.
