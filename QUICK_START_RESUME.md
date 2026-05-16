# Resume Feature - Quick Start Guide

## 🚀 5-Minute Setup

### Step 1: AWS Setup (2 minutes)
```
1. Create S3 bucket: coldreach-resumes
2. Create IAM user: coldreach-app
3. Get Access Key ID and Secret Access Key
```

### Step 2: Backend Configuration (1 minute)
```bash
cd backend

# Update .env
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=coldreach-resumes
```

### Step 3: Run Both Servers (2 minutes)
```bash
# Terminal 1 - Backend
cd backend && npm start

# Terminal 2 - Frontend
cd frontend && npm run dev
```

## ✅ Test It

1. **Sign Up with Resume**
   - Go to http://localhost:3000
   - Click "Sign Up"
   - Upload PDF resume
   - Should be redirected to dashboard

2. **View Resume**
   - On dashboard, see "📄 Your Resume" section
   - Click "Download" to open resume
   - Click "Replace" to upload new one
   - Click "Delete" to remove resume

3. **Share Profile**
   - Copy URL: http://localhost:3000/profile/1
   - Share with others
   - They can view your resume without login

## 📁 New Files Overview

### Backend
- `services/s3Service.js` - S3 upload/download operations
- `middleware/uploadToS3.js` - File upload middleware
- `controllers/resumeController.js` - Resume endpoints
- `routes/resumeRoutes.js` - Resume API routes

### Frontend
- `components/ResumeCard.tsx` - Resume UI component
- `app/profile/[userId]/page.tsx` - Public profile page

## 🔧 Key API Endpoints

```
POST   /api/auth/signup              - Signup with S3 resume
POST   /api/resume/upload            - Upload resume
GET    /api/resume/my-resume         - Get your resume
DELETE /api/resume/delete            - Delete resume
GET    /api/resume/view/:userId      - View public profile
```

## 🎯 Features

✅ Upload resume to S3  
✅ Download with signed URLs (1 hour expiry)  
✅ Replace old resume (auto-delete)  
✅ Delete resume  
✅ Share public profile  
✅ View other users' resumes  
✅ Beautiful UI with loading states  
✅ Full error handling  

## 📚 Documentation

- `RESUME_INTEGRATION_GUIDE.md` - Complete setup guide
- `backend/RESUME_FEATURE.md` - Backend API docs
- `frontend/RESUME_FEATURE_FRONTEND.md` - Frontend docs
- `RESUME_FEATURE_SUMMARY.md` - Full summary

## 🐛 Troubleshooting

**Resume not showing?**
- Check `.env` has AWS credentials
- Check backend logs for errors
- Refresh dashboard

**Download not working?**
- Signed URL might have expired (1 hour)
- Refresh dashboard to get new link
- Check AWS credentials

**Upload failing?**
- File must be PDF, DOC, or DOCX
- File must be < 10MB
- Check AWS bucket exists

## 🚢 Production Deployment

1. Set AWS credentials on hosting platform
2. Update `NEXT_PUBLIC_API_URL` to production backend
3. Test all resume operations
4. Deploy backend and frontend

---

**You're ready to go! 🎉**

Start with: `npm start` (backend) and `npm run dev` (frontend)
