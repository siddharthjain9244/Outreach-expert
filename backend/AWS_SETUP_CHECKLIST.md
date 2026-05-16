# AWS S3 Setup Checklist ✅

Complete step-by-step guide to get your AWS S3 resume feature working.

---

## Phase 1: AWS Account Setup (15 minutes)

### Step 1: Create S3 Bucket
- [ ] Go to AWS Console → S3
- [ ] Click "Create Bucket"
- [ ] Name: `coldreach-resumes` (or custom name)
- [ ] Region: `us-east-1` (or your preferred region)
- [ ] Block Public Access: **YES** (keep it private)
- [ ] Create the bucket
- [ ] Note the bucket name

### Step 2: Create IAM User
- [ ] Go to AWS Console → IAM → Users
- [ ] Click "Create User"
- [ ] Name: `coldreach-app`
- [ ] Select "Programmatic access"
- [ ] Click "Next"
- [ ] Don't add to any group (skip groups)
- [ ] Click "Create User"
- [ ] **Copy and save:**
  - [ ] Access Key ID
  - [ ] Secret Access Key
- [ ] Download CSV (for backup)

### Step 3: Attach IAM Policy
- [ ] Go to IAM → Users → coldreach-app
- [ ] Click "Add inline policy"
- [ ] Choose "JSON" tab
- [ ] Paste policy below:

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

- [ ] Replace `coldreach-resumes` with your bucket name if different
- [ ] Click "Review policy"
- [ ] Name: `ColdReachS3Access`
- [ ] Click "Create policy"

---

## Phase 2: Backend Configuration (5 minutes)

### Step 1: Update .env File
- [ ] Open `backend/.env`
- [ ] Add these lines:

```env
AWS_ACCESS_KEY_ID=your-access-key-here
AWS_SECRET_ACCESS_KEY=your-secret-key-here
AWS_REGION=us-east-1
AWS_S3_BUCKET=coldreach-resumes
```

- [ ] Replace values with your actual credentials
- [ ] **Save the file**
- [ ] **Do NOT commit** `.env` to git

### Step 2: Verify Dependencies
- [ ] Check aws-sdk is installed: `npm list aws-sdk`
- [ ] If not installed: `npm install aws-sdk`

---

## Phase 3: Test AWS Connection (5 minutes)

### Step 1: Run Test Script
- [ ] `cd backend`
- [ ] `npm run test:aws`
- [ ] Wait for test to complete

### Step 2: Check Results
- [ ] All tests show ✅ (green checks)
- [ ] If any ❌ (red X), follow troubleshooting below

### Step 3: Troubleshooting

**If Test Fails:**

| Issue | Solution |
|-------|----------|
| Missing AWS variables | Check `.env` has all 4 variables |
| Access Denied | Check IAM policy is attached to user |
| Bucket Not Found | Check bucket name and region match |
| Invalid Credentials | Verify Access Key ID and Secret |
| Policy Error | Ensure JSON policy is valid |

**Quick Fix:**
1. Check `.env` file again
2. Restart terminal/IDE
3. Run test again
4. Check AWS console for IAM errors

---

## Phase 4: Backend Server Test (5 minutes)

### Step 1: Start Backend
- [ ] `cd backend`
- [ ] `npm start`
- [ ] Wait for: "Server running on port 5000"

### Step 2: Check Logs
- [ ] No errors in console
- [ ] S3 is connected (no AWS errors)
- [ ] Database connected
- [ ] All APIs listening

---

## Phase 5: Frontend Test (5 minutes)

### Step 1: Start Frontend
- [ ] Open new terminal
- [ ] `cd frontend`
- [ ] `npm run dev`
- [ ] Wait for: "ready - started server on 0.0.0.0:3000"

### Step 2: Test in Browser
- [ ] Open http://localhost:3000
- [ ] Page loads without errors
- [ ] No CORS errors in console

---

## Phase 6: Feature Testing (10 minutes)

### Test 1: Signup with Resume
- [ ] Click "Sign Up"
- [ ] Fill form:
  - [ ] Name: "Test User"
  - [ ] Email: "test@example.com"
  - [ ] Password: "Test123!"
  - [ ] Target Role: "Engineer"
  - [ ] Resume: Upload a PDF file
- [ ] Click "Create Account"
- [ ] Should redirect to dashboard
- [ ] No errors in console

### Test 2: Dashboard Resume Section
- [ ] Should see "📄 Your Resume" section
- [ ] Resume status shows as "Stored in S3"
- [ ] "Download" button is visible
- [ ] "Replace" and "Delete" buttons visible

### Test 3: Download Resume
- [ ] Click "Download" button
- [ ] File should download to your computer
- [ ] Check downloaded file is the correct resume

### Test 4: Replace Resume
- [ ] Click "Replace" button
- [ ] Modal dialog opens
- [ ] Select a different PDF file
- [ ] Click "Upload"
- [ ] Should see success message
- [ ] Previous file should be deleted from S3

### Test 5: Delete Resume
- [ ] Click "Delete" button
- [ ] Confirmation dialog appears
- [ ] Click "Confirm Delete"
- [ ] Resume card shows empty state
- [ ] Can upload new resume again

### Test 6: Public Profile
- [ ] Note userId (check browser console or DB)
- [ ] Visit: http://localhost:3000/profile/1
- [ ] Should see user profile
- [ ] Resume download button visible
- [ ] Should be able to download without login

---

## Phase 7: Database Verification (5 minutes)

### Step 1: Check Database
```sql
-- Connect to MySQL
mysql -u root -p coldreach

-- View users table
SELECT id, name, email, resume_path FROM users;

-- Should see S3 URLs like:
-- https://s3.amazonaws.com/coldreach-resumes/resumes/1/resume-1234567890.pdf
```

### Step 2: Check S3 Files
- [ ] Go to AWS S3 Console
- [ ] Open bucket: `coldreach-resumes`
- [ ] Should see folder: `resumes/`
- [ ] Inside should have user ID folders (1, 2, etc.)
- [ ] Inside those should have resume files

---

## Phase 8: Production Deployment (Varies)

### Step 1: Choose Hosting
- [ ] Backend: Heroku, AWS, DigitalOcean, etc.
- [ ] Frontend: Vercel, Netlify, AWS, etc.

### Step 2: Backend Deployment
- [ ] Update `.env` variables on hosting platform
- [ ] Keep `.env` file **out of git** (use .gitignore)
- [ ] Deploy code to hosting
- [ ] Test APIs work
- [ ] Check logs for errors

### Step 3: Frontend Deployment
- [ ] Update `NEXT_PUBLIC_API_URL` to production API
- [ ] Deploy to hosting platform
- [ ] Test in production
- [ ] Verify APIs work

### Step 4: Monitoring
- [ ] Set up AWS CloudWatch alerts
- [ ] Monitor S3 costs
- [ ] Monitor API usage
- [ ] Check error logs regularly

---

## Verification Checklist

### AWS Setup ✅
- [ ] S3 bucket created
- [ ] IAM user created
- [ ] IAM policy attached
- [ ] Credentials saved

### Backend ✅
- [ ] `.env` configured with AWS variables
- [ ] `aws-sdk` installed
- [ ] Test script runs successfully
- [ ] Server starts without errors

### Frontend ✅
- [ ] No CORS errors
- [ ] Resume component renders
- [ ] Dashboard loads
- [ ] Signup form works

### Features ✅
- [ ] Upload resume works
- [ ] Download resume works
- [ ] Replace resume works
- [ ] Delete resume works
- [ ] Public profile works

### Database ✅
- [ ] Resume URLs stored in database
- [ ] Files appear in S3 bucket
- [ ] Old files deleted automatically
- [ ] User isolation working

---

## Files Created/Modified

| File | Status | Purpose |
|------|--------|---------|
| `test-aws.js` | ✅ NEW | Test AWS configuration |
| `AWS_TEST_GUIDE.md` | ✅ NEW | Detailed test guide |
| `TEST_AWS_QUICK_REF.md` | ✅ NEW | Quick reference |
| `AWS_SETUP_CHECKLIST.md` | ✅ NEW | This file |
| `package.json` | ✅ UPDATED | Added test:aws script |
| `backend/.env` | ✅ UPDATE | Add AWS variables |

---

## Quick Start Command Reference

```bash
# Test AWS connection
npm run test:aws

# Start backend
npm start

# Start frontend (different terminal)
npm run dev

# Run backend in development mode
npm run dev

# Initialize database
npm run init-db
```

---

## Common Issues & Solutions

### Issue: "Cannot find module 'aws-sdk'"
```bash
npm install aws-sdk
```

### Issue: "AWS_ACCESS_KEY_ID is not defined"
- Check `.env` file exists
- Check variables are spelled correctly
- Restart the terminal

### Issue: "Access Denied" in test
- Check IAM policy is attached
- Check policy has correct bucket name
- Wait a moment for IAM to propagate changes

### Issue: "Bucket does not exist"
- Check bucket name in `.env`
- Check bucket is in correct AWS region
- Create bucket if missing

### Issue: Signed URL not working
- Check S3 bucket permissions
- Check IAM policy includes `s3:GetObject`
- Try refreshing to get new signed URL

---

## Next Steps

1. ✅ Complete Phase 1 (AWS Setup)
2. ✅ Complete Phase 2 (Backend Config)
3. ✅ Complete Phase 3 (Test)
4. ✅ Complete Phase 4-7 (Testing)
5. Deploy to production

---

## Support Resources

- `AWS_TEST_GUIDE.md` - Detailed test information
- `TEST_AWS_QUICK_REF.md` - Quick reference card
- `RESUME_FEATURE.md` - Backend API docs
- `RESUME_INTEGRATION_GUIDE.md` - Full integration guide
- AWS Documentation: https://docs.aws.amazon.com/s3/

---

## Estimated Timeline

| Phase | Time |
|-------|------|
| Phase 1: AWS Setup | 15 min |
| Phase 2: Backend Config | 5 min |
| Phase 3: Test | 5 min |
| Phase 4: Backend Test | 5 min |
| Phase 5: Frontend Test | 5 min |
| Phase 6: Features | 10 min |
| Phase 7: Database | 5 min |
| **Total** | **~50 min** |

---

## Success Indicator

✅ **You're done when:**
- All 8 tests in `npm run test:aws` pass
- Resume upload/download works on dashboard
- Public profile page works
- Files appear in S3 bucket
- No errors in console

---

**Last Updated:** 2026-05-15  
**Status:** Ready to Use  
**Difficulty:** ⭐⭐ (Intermediate)

**Now run:** `npm run test:aws` 🚀
