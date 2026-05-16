# AWS Signature Version Fix

## Issue

When downloading resume, you see:

```
<Error>
<Code>InvalidRequest</Code>
<Message>The authorization mechanism you have provided is not supported. 
Please use AWS4-HMAC-SHA256.</Message>
</Error>
```

## Cause

AWS SDK v2 was using old signature version (v2), but AWS requires signature v4.

## Solution ✅

The fix has been applied to:
1. ✅ `services/s3Service.js` - Added `signatureVersion: 'v4'`
2. ✅ `test-aws.js` - Added `signatureVersion: 'v4'`

## What Changed

### Before
```js
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});
```

### After
```js
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1',
  signatureVersion: 'v4'  // ← Added this line
});
```

## What to Do Now

### 1. Restart Backend
```bash
cd backend
npm start
```

### 2. Test Again
- Try downloading resume from dashboard
- Should work without signature error

### 3. Run Test Script (Optional)
```bash
npm run test:aws
```

## Why This Happened

- AWS SDK v2 is deprecated (end of life)
- AWS now requires signature v4 for all requests
- v2 SDK defaults to older signature version
- Solution: Explicitly set `signatureVersion: 'v4'`

## Future Upgrade

For long-term, consider upgrading to AWS SDK v3:
```bash
npm install @aws-sdk/client-s3
```

But for now, v4 signature in v2 SDK works fine.

## Verification

Check download works by:
1. Go to dashboard
2. Click "Download" on resume
3. File should download (not show XML error)

---

**Status:** ✅ Fixed  
**Files Modified:** 2  
**Restart Required:** Yes

Restart your backend and try again! 🚀
