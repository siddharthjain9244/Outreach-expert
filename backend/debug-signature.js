#!/usr/bin/env node

/**
 * Debug AWS Signature Version Issue
 * Tests signed URL generation with v4 signature
 */

require('dotenv').config();
const AWS = require('aws-sdk');

console.log('\n=== AWS Signature Version Debug ===\n');

// Check environment
console.log('1. Environment Check:');
console.log('   AWS_ACCESS_KEY_ID:', process.env.AWS_ACCESS_KEY_ID ? '✓ Set' : '✗ Missing');
console.log('   AWS_SECRET_ACCESS_KEY:', process.env.AWS_SECRET_ACCESS_KEY ? '✓ Set' : '✗ Missing');
console.log('   AWS_REGION:', process.env.AWS_REGION || 'us-east-1');
console.log('   AWS_S3_BUCKET:', process.env.AWS_S3_BUCKET);

// Configure S3 with v4 signature
console.log('\n2. S3 Configuration:');
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1',
  signatureVersion: 'v4'
});

console.log('   ✓ S3 client created with signatureVersion: v4');
console.log('   ✓ Region:', s3.config.region);

// Test signed URL generation
console.log('\n3. Testing Signed URL Generation:');

const testKey = 'resumes/test/test-resume.pdf';
const params = {
  Bucket: process.env.AWS_S3_BUCKET,
  Key: testKey,
  Expires: 3600
};

console.log('   Bucket:', params.Bucket);
console.log('   Key:', params.Key);
console.log('   Expires:', params.Expires);

// Method 1: Try getSignedUrlPromise (recommended)
console.log('\n4. Method 1: getSignedUrlPromise (v4 compatible)');
s3.getSignedUrlPromise('getObject', params)
  .then(url => {
    console.log('   ✓ Signed URL generated successfully');
    console.log('   Length:', url.length);
    console.log('   Contains X-Amz-Signature:', url.includes('X-Amz-Signature') ? '✓ Yes' : '✗ No');
    console.log('   Contains X-Amz-Algorithm=AWS4-HMAC-SHA256:',
      url.includes('X-Amz-Algorithm=AWS4-HMAC-SHA256') ? '✓ Yes' : '✗ No');
    console.log('\n   First 150 chars of URL:');
    console.log('   ', url.substring(0, 150) + '...');

    // Method 2: Also try getSignedUrl (for comparison)
    console.log('\n5. Method 2: getSignedUrl (legacy)');
    const legacyUrl = s3.getSignedUrl('getObject', params);
    console.log('   ✓ Signed URL generated');
    console.log('   Length:', legacyUrl.length);
    console.log('   Contains X-Amz-Signature:', legacyUrl.includes('X-Amz-Signature') ? '✓ Yes' : '✗ No');
    console.log('   Contains X-Amz-Algorithm=AWS4-HMAC-SHA256:',
      legacyUrl.includes('X-Amz-Algorithm=AWS4-HMAC-SHA256') ? '✓ Yes' : '✗ No');

    console.log('\n6. Summary:');
    console.log('   ✓ Both methods can generate signed URLs');
    console.log('   ✓ getSignedUrlPromise is recommended (async/await)');

    console.log('\n7. Next Steps:');
    console.log('   1. Restart backend: npm start');
    console.log('   2. Try downloading resume again');
    console.log('   3. If still failing, check:');
    console.log('      - AWS credentials are not expired');
    console.log('      - S3 bucket exists and is accessible');
    console.log('      - IAM permissions include s3:GetObject');
    console.log('      - Region matches bucket region');

    console.log('\n✓ Debug complete\n');
  })
  .catch(err => {
    console.log('   ✗ Error:', err.message);
    console.log('   Code:', err.code);

    console.log('\n6. Troubleshooting:');
    if (err.code === 'AccessDenied') {
      console.log('   - Check IAM permissions');
      console.log('   - Check S3 bucket policy');
      console.log('   - Check AWS credentials are correct');
    } else if (err.code === 'NoSuchBucket') {
      console.log('   - S3 bucket does not exist');
      console.log('   - Check AWS_S3_BUCKET in .env');
      console.log('   - Create bucket if missing');
    } else if (err.code === 'InvalidAccessKeyId') {
      console.log('   - AWS credentials are invalid');
      console.log('   - Generate new access keys in IAM console');
      console.log('   - Update .env with new credentials');
    }

    console.log('\n✗ Debug failed - fix issues above\n');
    process.exit(1);
  });
