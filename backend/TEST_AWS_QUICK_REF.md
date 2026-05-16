# AWS Test Script - Quick Reference

## Run the Test

```bash
cd backend
npm run test:aws
```

## What It Does

Tests your AWS S3 configuration in 8 steps:

1. ✅ Environment variables loaded
2. ✅ AWS SDK configured
3. ✅ S3 bucket accessible
4. ✅ Can upload files
5. ✅ Can generate signed URLs
6. ✅ Can retrieve file metadata
7. ✅ Can delete files
8. ✅ IAM permissions listed

## Before Running

### Add to `.env`

```env
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
```

### Create AWS Resources

1. **S3 Bucket**: `coldreach-resumes`
2. **IAM User**: `coldreach-app`
3. **IAM Policy**: S3 permissions below

### IAM Policy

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

## Expected Output

```
✅ AWS_ACCESS_KEY_ID is set
✅ AWS_SECRET_ACCESS_KEY is set
✅ AWS_REGION is set
✅ AWS_S3_BUCKET is set
✅ AWS Region: us-east-1
✅ Successfully connected to bucket: coldreach-resumes
✅ File uploaded successfully
✅ Signed URL generated (expires in 1 hour)
✅ File metadata retrieved successfully
✅ File deleted successfully
✅ Tests Passed: 8
✅ All tests passed! Your AWS S3 setup is working correctly.
```

## If Test Fails

| Error | Solution |
|-------|----------|
| Missing `AWS_*` variables | Add to `.env` and reload |
| Access Denied to bucket | Check IAM policy attached |
| Bucket not found | Check bucket name and region |
| NoSuchBucket | Create S3 bucket first |
| InvalidAccessKeyId | Check AWS credentials |
| Permissions denied | Add IAM policy with correct resource |

## Next Steps After Pass

```bash
# Start backend
npm start

# In another terminal, start frontend
cd frontend
npm run dev

# Visit http://localhost:3000
# Sign up and test resume upload
```

## Files Modified/Created

- ✅ `backend/test-aws.js` - Test script
- ✅ `backend/AWS_TEST_GUIDE.md` - Full guide
- ✅ `backend/package.json` - Added npm script
- ✅ `backend/.env` - Add AWS variables

## Script Details

**Language:** Node.js  
**Dependencies:** aws-sdk, dotenv  
**Runtime:** ~10-30 seconds  
**Creates Test Files:** Yes (auto-deleted)  
**Safe to Run:** Yes (only in `resumes/test/` folder)  

## Useful AWS CLI Commands

```bash
# Test bucket access
aws s3 ls s3://coldreach-resumes

# Upload test file
aws s3 cp myresume.pdf s3://coldreach-resumes/test/

# List files
aws s3 ls s3://coldreach-resumes/

# Delete file
aws s3 rm s3://coldreach-resumes/test/myresume.pdf
```

## Troubleshooting

```bash
# Test with explicit credentials
AWS_ACCESS_KEY_ID=xxx AWS_SECRET_ACCESS_KEY=yyy npm run test:aws

# Test with verbose output
DEBUG=* npm run test:aws

# Check .env is loaded
grep AWS backend/.env
```

---

**Run it now:** `npm run test:aws` 🚀
