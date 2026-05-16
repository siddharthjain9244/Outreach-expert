# AWS S3 Test Script Guide

Complete guide for testing your AWS S3 configuration.

## Overview

The `test-aws.js` script tests your AWS S3 setup for the ColdReach resume feature.

**What it tests:**
1. ✅ Environment variables are set
2. ✅ AWS credentials are correct
3. ✅ S3 bucket exists and is accessible
4. ✅ Can upload files to S3
5. ✅ Can generate signed download URLs
6. ✅ Can delete files from S3
7. ✅ IAM permissions are configured

## Prerequisites

### 1. AWS S3 Bucket Created
```bash
# AWS Console → S3 → Create Bucket
# Name: coldreach-resumes (or your preferred name)
# Region: us-east-1
# Block all public access: YES
```

### 2. IAM User Created
```bash
# AWS Console → IAM → Users → Create User
# Name: coldreach-app
# Type: Programmatic access
# Get: Access Key ID and Secret Access Key
```

### 3. IAM Policy Attached
Attach this inline policy to your IAM user:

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

Replace `coldreach-resumes` with your actual bucket name.

### 4. Environment Variables Set

Create/update `backend/.env`:

```env
# Existing variables...
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=coldreach
JWT_SECRET=your_secret_key
OPENAI_API_KEY=sk-xxx
SCRAPE_DO_API_KEY=xxx
CURRENTS_API_KEY=xxx
NODE_ENV=development

# Add these AWS variables:
AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXX
AWS_SECRET_ACCESS_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
AWS_REGION=us-east-1
AWS_S3_BUCKET=coldreach-resumes
```

## Running the Test

### Method 1: Using npm script

```bash
cd backend
npm run test:aws
```

### Method 2: Direct Node execution

```bash
cd backend
node test-aws.js
```

## Test Output

### ✅ Success Output

```
============================================================
AWS S3 Resume Feature Test
============================================================

============================================================
Test 1: Environment Variables
============================================================
✅ AWS_ACCESS_KEY_ID is set
✅ AWS_SECRET_ACCESS_KEY is set
✅ AWS_REGION is set
✅ AWS_S3_BUCKET is set

============================================================
Test 2: AWS Configuration
============================================================
✅ AWS Region: us-east-1
ℹ️  S3 Bucket: coldreach-resumes

============================================================
Test 3: S3 Bucket Access
============================================================
✅ Successfully connected to bucket: coldreach-resumes

============================================================
Test 4: Upload Test File
============================================================
✅ File uploaded successfully
ℹ️  Location: https://s3.amazonaws.com/coldreach-resumes/resumes/test/test-resume-1234567890.txt
ℹ️  ETag: "abc123def456..."

============================================================
Test 5: Generate Signed Download URL
============================================================
✅ Signed URL generated (expires in 1 hour)
ℹ️  URL (first 100 chars): https://s3.amazonaws.com/coldreach-resumes/resumes/test/test-re...

============================================================
Test 6: Verify Signed URL (Retrieve File Metadata)
============================================================
✅ File metadata retrieved successfully
ℹ️  File Size: 100 bytes
ℹ️  Last Modified: 2026-05-15T10:30:00.000Z
ℹ️  Content Type: text/plain

============================================================
Test 7: Delete Test File
============================================================
✅ File deleted successfully

============================================================
Test 8: IAM Permissions Check
============================================================
ℹ️  Required IAM permissions for ColdReach:
  • s3:PutObject - Upload files
  • s3:GetObject - Download files
  • s3:DeleteObject - Delete files

Attach this policy to your IAM user:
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

============================================================
Test Summary
============================================================
✅ Tests Passed: 8
✅ All tests passed! Your AWS S3 setup is working correctly.

============================================================
Next Steps
============================================================
ℹ️  You can now:
  1. Start the backend: npm start
  2. Sign up with a resume
  3. Test resume upload/download on the dashboard
```

### ❌ Failure Cases

#### Missing Environment Variables
```
❌ AWS_ACCESS_KEY_ID is missing
❌ AWS_SECRET_ACCESS_KEY is missing
...
Cannot continue without all environment variables.

Please add these to your .env file:
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
```

**Solution:** Add the missing variables to `.env` and try again.

#### Cannot Access Bucket
```
❌ Failed to access bucket: User: arn:aws:iam::123456789012:user/coldreach-app 
   is not authorized to perform: s3:ListBucket on resource: 
   arn:aws:s3:::coldreach-resumes

⚠️  Make sure:
  1. S3 bucket exists
  2. AWS credentials are correct
  3. IAM user has S3 permissions
```

**Solutions:**
1. Check bucket name in `.env` is correct
2. Check AWS credentials are not expired
3. Check IAM user has S3 permissions
4. Check bucket exists in the correct region

#### Access Denied on Upload
```
❌ Failed to upload test file: User: arn:aws:iam::123456789012:user/coldreach-app 
   is not authorized to perform: s3:PutObject on resource: 
   arn:aws:s3:::coldreach-resumes/resumes/test/test-resume-1234567890.txt

⚠️  Make sure:
  1. AWS credentials are correct
  2. IAM user has s3:PutObject permission
  3. S3 bucket exists and is accessible
```

**Solutions:**
1. Check IAM policy has `s3:PutObject` action
2. Check IAM policy resource matches bucket name
3. Check IAM policy is not denied elsewhere
4. Try using the AWS Console to manually upload a file to test

## Troubleshooting

### Issue: "Access Denied" errors

**Cause:** IAM user doesn't have the required permissions.

**Solution:**
1. Go to AWS IAM Console
2. Select your user (e.g., `coldreach-app`)
3. Add inline policy with permissions above
4. Wait a moment for the policy to propagate
5. Run test again

### Issue: "NoSuchBucket" error

**Cause:** S3 bucket doesn't exist or wrong name.

**Solution:**
1. Check bucket name in `.env` matches AWS S3 console
2. Ensure bucket is in the correct region (`AWS_REGION`)
3. Create the bucket if it doesn't exist
4. Verify bucket is not deleted

### Issue: "InvalidAccessKeyId" error

**Cause:** AWS credentials are wrong or expired.

**Solution:**
1. Verify `AWS_ACCESS_KEY_ID` is correct
2. Verify `AWS_SECRET_ACCESS_KEY` is correct
3. Check credentials haven't expired
4. Generate new credentials if needed
5. Ensure `.env` file was reloaded after updating

### Issue: Test hangs or times out

**Cause:** Network issue or AWS service issue.

**Solution:**
1. Check internet connection
2. Check AWS is not experiencing outages
3. Verify AWS credentials and region are correct
4. Try running test again

### Issue: "Expired token" error

**Cause:** Your temporary security credentials have expired.

**Solution:**
1. Use permanent access keys instead of temporary ones
2. Generate new access keys in IAM Console
3. Update `.env` with new credentials

## Test Details

### What Each Test Does

**Test 1: Environment Variables**
- Checks all required AWS variables are in `.env`
- Does NOT validate if values are correct

**Test 2: AWS Configuration**
- Logs the AWS region and bucket name
- Verifies AWS SDK is properly configured

**Test 3: S3 Bucket Access**
- Tests connection to S3 bucket
- Verifies bucket exists and is accessible
- **Most common failure point**

**Test 4: Upload Test File**
- Creates a small test file in S3
- Uploads to: `s3://bucket/resumes/test/test-resume-{timestamp}.txt`
- Tests `s3:PutObject` permission

**Test 5: Generate Signed URL**
- Generates a temporary download URL
- URL is valid for 1 hour
- Tests signed URL functionality

**Test 6: Verify File Metadata**
- Retrieves uploaded file metadata
- Tests `s3:GetObject` permission
- Verifies file properties

**Test 7: Delete Test File**
- Deletes the test file from S3
- Tests `s3:DeleteObject` permission
- Cleans up after test

**Test 8: IAM Permissions Check**
- Displays required IAM permissions
- Shows example IAM policy

## Next Steps After Passing

1. **Start Backend:**
   ```bash
   npm start
   # or for development
   npm run dev
   ```

2. **Start Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Test Resume Feature:**
   - Go to http://localhost:3000
   - Sign up with a resume file
   - Check dashboard for resume section
   - Download/replace/delete resume
   - Share profile link with others

## Files Tested

The script automatically creates and deletes test files:
- **Location:** `s3://your-bucket/resumes/test/`
- **Pattern:** `test-resume-{timestamp}.txt`
- **Retention:** Deleted after test completes
- **Size:** ~100 bytes

## Debugging

### Check Logs

If test fails, check:
1. AWS IAM user is active
2. AWS credentials are correct
3. IAM policy is attached to user
4. IAM policy has correct bucket name
5. S3 bucket exists and is not deleted

### Manual Testing in AWS Console

1. Go to S3 Console
2. Select your bucket
3. Try to upload a file manually
4. If that fails, the issue is with bucket/permissions
5. If that works, the issue is with credentials in `.env`

### Use AWS CLI to Test

```bash
# Configure AWS CLI
aws configure

# Test S3 access
aws s3 ls s3://coldreach-resumes

# Upload test file
aws s3 cp test.txt s3://coldreach-resumes/test/

# List files
aws s3 ls s3://coldreach-resumes/resumes/test/

# Delete test file
aws s3 rm s3://coldreach-resumes/test/test.txt
```

## Support

### Getting Help

1. Check error message carefully
2. Follow the "Solutions" in troubleshooting section
3. Check AWS documentation
4. Check IAM policy is valid JSON

### Common IAM Policy Mistakes

❌ Wrong resource (missing `/*`):
```json
"Resource": "arn:aws:s3:::coldreach-resumes"  // Wrong!
```

✅ Correct resource:
```json
"Resource": "arn:aws:s3:::coldreach-resumes/*"  // Right!
```

❌ Wrong bucket name in resource:
```json
"Resource": "arn:aws:s3:::my-bucket/*"  // If your bucket is coldreach-resumes
```

✅ Correct:
```json
"Resource": "arn:aws:s3:::coldreach-resumes/*"
```

## Tips

- Run test after any configuration changes
- Keep test output for debugging
- Test before deploying to production
- Run test periodically to verify setup
- Delete test files manually if cleanup fails

---

**Last Updated:** 2026-05-15
**Status:** Ready for Use
