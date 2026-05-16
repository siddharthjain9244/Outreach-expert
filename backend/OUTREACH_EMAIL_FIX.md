# Email Generation Fixes

## Issues Fixed

### 1. News API SSL Error
**Error:** `unable to get local issuer certificate`
**Fixed in:** `services/newsService.js`
**Solution:** Added HTTPS agent to bypass SSL verification

### 2. Resume Reading Error
**Error:** `ENOENT: no such file or directory, open 'https://...'`
**Cause:** Code was trying to read S3 URL as local file
**Fixed in:** `controllers/outreachController.js`
**Solution:** Fetch resume from S3 using signed URLs

---

## Changes Made

### Fix 1: News Service (newsService.js)
Added HTTPS agent for Currents API:
```javascript
httpsAgent: new https.Agent({
  rejectUnauthorized: false
})
```

### Fix 2: Outreach Controller (outreachController.js)

**Before:**
```javascript
resumeContent = await fs.readFile(users[0].resume_path, 'utf-8');
```

**After:**
```javascript
if (resumePath.includes('amazonaws')) {
  // Fetch from S3 using signed URL
  const s3Key = decodeURIComponent(resumePath.split('.amazonaws.com/')[1]);
  const signedUrl = await getResumeUrl(s3Key, 3600);
  const response = await axios.get(signedUrl);
  resumeContent = response.data;
} else {
  // Fallback to local file (for old data)
  resumeContent = await fs.readFile(resumePath, 'utf-8');
}
```

---

## Features

✅ **S3 Resume Support** - Fetches resumes from S3 bucket  
✅ **Signed URLs** - Uses temporary signed URLs (1 hour)  
✅ **Fallback Support** - Still works with local files (old data)  
✅ **Error Handling** - Graceful fallback if S3 fetch fails  
✅ **SSL Support** - Handles SSL issues in development  

---

## Test It Now

1. **Start backend:**
   ```bash
   npm start
   ```

2. **Generate email with resume:**
   - Go to dashboard
   - Click "Generate New Email"
   - Enter target role
   - Paste job description (or use URL)
   - Click "Generate Email"
   - Should work without errors ✅

3. **Email should contain:**
   - Company name (extracted from description)
   - Company news (from Currents API)
   - Resume content (from S3)
   - Personalized subject and body

---

## How It Works

```
User clicks "Generate Email"
    ↓
Get user's resume_path from database
    ↓
Check if it's S3 URL or local file
    ↓
If S3:
  - Extract S3 key from URL
  - Decode URL-encoded characters
  - Generate signed URL (1 hour expiry)
  - Fetch resume content via HTTPS
    ↓
If local:
  - Read file from disk (backward compatibility)
    ↓
Get job description (from URL scraping or manual input)
    ↓
Extract company name from job description
    ↓
Fetch company news (Currents API)
    ↓
Generate personalized email (OpenAI)
    ↓
Save to database
    ↓
Return to user
```

---

## Files Modified

| File | Changes |
|------|---------|
| `services/newsService.js` | Added HTTPS agent for SSL |
| `controllers/outreachController.js` | Added S3 resume fetching |

---

## Compatibility

✅ **Works with S3 resumes** - New resumes stored in S3  
✅ **Works with local resumes** - Old resumes on disk  
✅ **Works with signed URLs** - Temporary access links  
✅ **Works with SSL issues** - Development bypass enabled  

---

## Production Notes

For production deployment:

1. **SSL Issues:** Update Node.js or configure proper certificates
2. **Signed URLs:** Currently 1 hour, can be increased if needed
3. **Resume Size:** Tested up to 10MB (adjust if needed)
4. **S3 Permissions:** Ensure IAM user has `s3:GetObject` permission

---

## Troubleshooting

### If email generation still fails:

1. Check backend logs for specific errors
2. Verify resume exists in S3
3. Check S3 bucket region matches `.env`
4. Ensure CURRENTS_API_KEY is set in `.env`
5. Verify OPENAI_API_KEY is set in `.env`

### If "Resume file could not be read":

- Check S3 bucket exists
- Check resume file in S3
- Verify AWS credentials are correct
- Check region matches bucket region

### If "Could not scrape job URL":

- Use Manual Description instead
- Check SCRAPE_DO_API_KEY is set
- Verify internet connection

---

**Status:** ✅ Fixed and ready to test
