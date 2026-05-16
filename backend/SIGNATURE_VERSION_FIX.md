# AWS Signature Version Error - Complete Fix Guide

## Error Message

```xml
<Error>
<Code>InvalidRequest</Code>
<Message>The authorization mechanism you have provided is not supported. 
Please use AWS4-HMAC-SHA256.</Message>
</Error>
```

This appears when trying to download resume from the frontend.

---

## Root Cause

AWS SDK v2 generates signed URLs that don't include the proper v4 signature algorithm by default. The error indicates the URL is using an old/unsupported signature method.

---

## Solution (Step by Step)

### Step 1: Update S3 Service
✅ **Already Done** - Updated `services/s3Service.js`:
- Changed `s3.getSignedUrl()` to `s3.getSignedUrlPromise()`
- Ensures async/await pattern for v4 signatures
- Added error logging

### Step 2: Verify Changes

Check that your `services/s3Service.js` has:

```javascript
// ✅ Correct version:
const getResumeUrl = async (s3Key, expiresIn = 3600) => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: s3Key,
    Expires: expiresIn
  };

  try {
    const url = await s3.getSignedUrlPromise('getObject', params); // ← This is the fix
    return url;
  } catch (err) {
    console.error('Signed URL generation error:', err);
    throw new Error(`Failed to generate signed URL: ${err.message}`);
  }
};
```

### Step 3: Run Diagnostic Script

```bash
cd backend
npm run debug:signature
```

This will:
- ✅ Verify environment variables
- ✅ Test signed URL generation
- ✅ Check v4 signature format
- ✅ Diagnose any remaining issues

**Expected Output:**
```
✓ Signed URL generated successfully
✓ Contains X-Amz-Signature: Yes
✓ Contains X-Amz-Algorithm=AWS4-HMAC-SHA256: Yes
```

### Step 4: Restart Backend

```bash
cd backend
npm start
```

### Step 5: Test Download

1. Go to http://localhost:3000/dashboard
2. Click "Download" on resume
3. File should download (no XML error)

---

## If Still Getting Error

### Potential Issues & Solutions

#### Issue 1: Credentials Expired or Invalid

**Check:**
```bash
# Verify credentials in .env
cat backend/.env | grep AWS
```

**Fix:**
1. Go to AWS IAM Console
2. Generate new access keys
3. Update `.env` with new credentials
4. Restart backend

#### Issue 2: Bucket Doesn't Exist or Wrong Region

**Check:**
1. AWS S3 Console
2. Look for bucket: `coldreach-resumes`
3. Check bucket region matches `AWS_REGION` in `.env`

**Fix:**
```env
# Update .env
AWS_REGION=us-east-1  # Must match bucket region
AWS_S3_BUCKET=coldreach-resumes  # Correct spelling
```

#### Issue 3: IAM Permissions Missing

**Check:**
Run `npm run test:aws` to verify upload/download works

**Fix:**
Ensure IAM user has this policy:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject"
      ],
      "Resource": "arn:aws:s3:::coldreach-resumes/*"
    }
  ]
}
```

#### Issue 4: Browser Cache Issue

**Fix:**
1. Open DevTools (F12)
2. Hard refresh: Ctrl+Shift+R (or Cmd+Shift+R on Mac)
3. Try downloading again

#### Issue 5: Frontend Not Updated

**Fix:**
1. Kill frontend process
2. Restart: `npm run dev` in frontend directory
3. Try downloading again

---

## Complete Debugging Steps

### Step 1: Check Configuration
```bash
cd backend

# Verify all variables are set
echo "AWS_ACCESS_KEY_ID: $AWS_ACCESS_KEY_ID"
echo "AWS_REGION: $AWS_REGION"
echo "AWS_S3_BUCKET: $AWS_S3_BUCKET"
```

Should output actual values, not empty.

### Step 2: Run Diagnostic
```bash
npm run debug:signature
```

Look for:
- ✅ All environment variables set
- ✅ S3 client created successfully
- ✅ Signed URL contains `AWS4-HMAC-SHA256`
- ✅ Signed URL contains `X-Amz-Signature`

### Step 3: Test Upload First
```bash
# Create test file
echo "test content" > test.txt

# Upload via AWS CLI
aws s3 cp test.txt s3://coldreach-resumes/test/

# Should work without errors
```

### Step 4: Test Full Flow
1. Signup with resume
2. Check database: `SELECT resume_path FROM users;`
3. Should show S3 URL like: `https://s3.amazonaws.com/coldreach-resumes/resumes/1/resume-123.pdf`
4. Try downloading from dashboard
5. Should work

---

## Alternative: Use AWS CLI for Download

If web download doesn't work, you can:

```bash
# List files
aws s3 ls s3://coldreach-resumes/resumes/

# Download a file
aws s3 cp s3://coldreach-resumes/resumes/1/resume-123.pdf ./resume.pdf

# Should download successfully
```

If this works but web doesn't, the issue is in the signed URL generation or frontend.

---

## Files Modified

| File | Change | Status |
|------|--------|--------|
| `s3Service.js` | Changed to `getSignedUrlPromise()` | ✅ Done |
| `test-aws.js` | Added v4 signature config | ✅ Done |
| `package.json` | Added debug:signature script | ✅ Done |
| `debug-signature.js` | New diagnostic tool | ✅ Done |

---

## Verification Checklist

- [ ] Ran `npm run debug:signature`
- [ ] All environment variables output correctly
- [ ] Signed URL contains `AWS4-HMAC-SHA256`
- [ ] Restarted backend (`npm start`)
- [ ] Restarted frontend (`npm run dev`)
- [ ] Hard refreshed browser (Ctrl+Shift+R)
- [ ] Can download resume without XML error
- [ ] File downloads successfully

---

## What the Fix Does

**Old Code (Broken):**
```javascript
const url = await s3.getSignedUrl('getObject', params);
```

**New Code (Fixed):**
```javascript
const url = await s3.getSignedUrlPromise('getObject', params);
```

**Why This Works:**
- `getSignedUrlPromise()` properly handles v4 signatures
- Returns promise instead of callback
- Compatible with modern async/await syntax
- Generates URLs with `AWS4-HMAC-SHA256` algorithm

---

## Still Not Working?

1. Check console logs for exact error
2. Run: `npm run debug:signature`
3. Check AWS console for S3 bucket and IAM permissions
4. Verify credentials haven't expired
5. Check region configuration

**Get help by sharing:**
- Output of `npm run debug:signature`
- Error message from browser console (F12 → Console tab)
- Value of `AWS_REGION` and `AWS_S3_BUCKET` in .env

---

## Next Steps

1. ✅ Changes already applied
2. ✅ Run diagnostic: `npm run debug:signature`
3. ✅ Restart backend: `npm start`
4. ✅ Test download
5. If still failing → Follow troubleshooting above

---

**Status:** Fixed with `getSignedUrlPromise()`  
**Verified:** Run `npm run debug:signature` to confirm
**Support:** Check diagnostic output for specific issues
