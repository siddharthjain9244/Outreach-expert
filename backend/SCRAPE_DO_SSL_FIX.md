# Scrape.do SSL Certificate Error Fix

## Error
```
Scrape error: unable to get local issuer certificate
```

## Cause
Node.js cannot verify SSL certificates for the scrape.do API. Common causes:
1. Node.js certificate bundle is outdated
2. Corporate firewall/proxy intercepting HTTPS
3. Network issues
4. Development machine SSL issues

## Solution Applied ✅

Updated `services/scrapeService.js` to disable SSL verification for development:

```javascript
httpsAgent: new (require('https').Agent)({
  rejectUnauthorized: false
})
```

This allows self-signed certificates and bypasses strict SSL validation.

## Warning ⚠️

**Development Only:** This setting is OK for development but should NOT be used in production.

For production, either:
1. Fix Node.js certificates
2. Update Node.js to latest version
3. Use a corporate proxy configuration

## What Changed

**Before:**
```javascript
const response = await axios.get('https://api.scrape.do', {
  params: { ... },
  timeout: 15000
});
```

**After:**
```javascript
const response = await axios.get('https://api.scrape.do', {
  params: { ... },
  timeout: 15000,
  httpsAgent: new (require('https').Agent)({
    rejectUnauthorized: false
  })
});
```

## Test It

1. Start backend: `npm start`
2. Try generating email with job URL
3. Scraping should work now

## Alternative Solutions (If Still Failing)

### Option 1: Update Node.js
```bash
# Check version
node --version

# Update to latest (if not already)
# Use nvm: nvm install node
```

### Option 2: Set Environment Variable
```bash
NODE_TLS_REJECT_UNAUTHORIZED=0 npm start
```

### Option 3: Use Manual Description (No Scraping)
In the email generator, use "Manual Description" tab instead of Job URL. This skips scrape.do entirely.

### Option 4: Fix Corporate Proxy
If behind corporate firewall:
```bash
npm config set https-proxy [proxy-address]
```

## Production Deployment

For production, use one of these approaches:

**1. Update Node.js Certificates:**
```bash
npm install -g n
n latest
```

**2. Configure AWS Lambda/Heroku:**
- Most cloud platforms have proper SSL setup
- No code changes needed

**3. Use Environment Variable (Temporary):**
```
NODE_TLS_REJECT_UNAUTHORIZED=0
```

**4. Proper SSL Configuration:**
```javascript
// For production - use proper certificate handling
const https = require('https');
const fs = require('fs');

const agent = new https.Agent({
  cert: fs.readFileSync('path/to/cert.pem'),
  key: fs.readFileSync('path/to/key.pem')
});
```

## Testing

After fix, test by:

1. Dashboard → Generate Email
2. Enter any job URL (e.g., LinkedIn job post)
3. Click "Generate Email"
4. Should scrape job details without SSL error
5. Email should generate successfully

## Files Modified

- ✅ `services/scrapeService.js` - Added HTTPS agent

## Status

✅ Fixed for development  
⚠️ Needs production configuration

Now you can:
1. Start backend: `npm start`
2. Test email generation with job URLs
3. Scraping should work without SSL errors
