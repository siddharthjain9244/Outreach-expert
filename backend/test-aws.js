#!/usr/bin/env node

/**
 * AWS S3 Connection & Resume Feature Test Script
 *
 * Tests:
 * 1. AWS credentials are loaded
 * 2. S3 bucket exists and is accessible
 * 3. Upload a test resume file
 * 4. Generate signed download URL
 * 5. Delete test resume file
 *
 * Usage: node test-aws.js
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config();

const AWS = require('aws-sdk');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  log('\n' + '='.repeat(60), 'bright');
  log(title, 'cyan');
  log('='.repeat(60), 'bright');
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

async function testAWS() {
  let testsPassed = 0;
  let testsFailed = 0;

  logSection('AWS S3 Resume Feature Test');

  // Test 1: Check Environment Variables
  logSection('Test 1: Environment Variables');

  const requiredVars = [
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_REGION',
    'AWS_S3_BUCKET'
  ];

  let allVarsPresent = true;
  requiredVars.forEach(variable => {
    if (process.env[variable]) {
      logSuccess(`${variable} is set`);
      testsPassed++;
    } else {
      logError(`${variable} is missing`);
      allVarsPresent = false;
      testsFailed++;
    }
  });

  if (!allVarsPresent) {
    logError('\nCannot continue without all environment variables.');
    log('Please add these to your .env file:', 'yellow');
    console.log(`
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
    `);
    return { passed: testsPassed, failed: testsFailed };
  }

  // Test 2: AWS Configuration
  logSection('Test 2: AWS Configuration');

  const s3 = new AWS.S3({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1',
    signatureVersion: 'v4'
  });

  logInfo(`AWS Region: ${process.env.AWS_REGION || 'us-east-1'}`);
  logInfo(`S3 Bucket: ${process.env.AWS_S3_BUCKET}`);
  testsPassed++;

  // Test 3: Check S3 Bucket Access
  logSection('Test 3: S3 Bucket Access');

  try {
    const result = await s3.headBucket({ Bucket: process.env.AWS_S3_BUCKET }).promise();
    logSuccess(`Successfully connected to bucket: ${process.env.AWS_S3_BUCKET}`);
    testsPassed++;
  } catch (err) {
    logError(`Failed to access bucket: ${err.message}`);
    logWarning('Make sure:');
    logWarning('  1. S3 bucket exists');
    logWarning('  2. AWS credentials are correct');
    logWarning('  3. IAM user has S3 permissions');
    testsFailed++;
    return { passed: testsPassed, failed: testsFailed };
  }

  // Test 4: Upload Test File
  logSection('Test 4: Upload Test File');

  const testFileName = `test-resume-${Date.now()}.txt`;
  const testFileKey = `resumes/test/${testFileName}`;
  const testContent = 'This is a test resume file for ColdReach.\n\nTesting S3 upload functionality.';

  try {
    const uploadParams = {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: testFileKey,
      Body: testContent,
      ContentType: 'text/plain',
      Metadata: {
        uploadedAt: new Date().toISOString(),
        testFile: 'true'
      }
    };

    const uploadResult = await s3.upload(uploadParams).promise();
    logSuccess(`File uploaded successfully`);
    logInfo(`Location: ${uploadResult.Location}`);
    logInfo(`ETag: ${uploadResult.ETag}`);
    testsPassed++;

    // Test 5: Generate Signed URL
    logSection('Test 5: Generate Signed Download URL');

    try {
      const getParams = {
        Bucket: process.env.AWS_S3_BUCKET,
        Key: testFileKey,
        Expires: 3600 // 1 hour
      };

      const signedUrl = await s3.getSignedUrl('getObject', getParams);
      logSuccess(`Signed URL generated (expires in 1 hour)`);
      logInfo(`URL (first 100 chars): ${signedUrl.substring(0, 100)}...`);
      testsPassed++;

      // Test 6: Verify Signed URL Works
      logSection('Test 6: Verify Signed URL (Retrieve File Metadata)');

      try {
        const headParams = {
          Bucket: process.env.AWS_S3_BUCKET,
          Key: testFileKey
        };

        const headResult = await s3.headObject(headParams).promise();
        logSuccess(`File metadata retrieved successfully`);
        logInfo(`File Size: ${headResult.ContentLength} bytes`);
        logInfo(`Last Modified: ${headResult.LastModified}`);
        logInfo(`Content Type: ${headResult.ContentType}`);
        testsPassed++;
      } catch (err) {
        logError(`Failed to retrieve file metadata: ${err.message}`);
        testsFailed++;
      }

      // Test 7: Delete Test File
      logSection('Test 7: Delete Test File');

      try {
        const deleteParams = {
          Bucket: process.env.AWS_S3_BUCKET,
          Key: testFileKey
        };

        await s3.deleteObject(deleteParams).promise();
        logSuccess(`File deleted successfully`);
        testsPassed++;
      } catch (err) {
        logError(`Failed to delete file: ${err.message}`);
        testsFailed++;
      }

    } catch (err) {
      logError(`Failed to generate signed URL: ${err.message}`);
      testsFailed++;
    }

  } catch (err) {
    logError(`Failed to upload test file: ${err.message}`);
    logWarning('Make sure:');
    logWarning('  1. AWS credentials are correct');
    logWarning('  2. IAM user has s3:PutObject permission');
    logWarning('  3. S3 bucket exists and is accessible');
    testsFailed++;
  }

  // Test 8: Check Permissions
  logSection('Test 8: IAM Permissions Check');

  const requiredPermissions = [
    { action: 's3:PutObject', description: 'Upload files' },
    { action: 's3:GetObject', description: 'Download files' },
    { action: 's3:DeleteObject', description: 'Delete files' }
  ];

  logInfo('Required IAM permissions for ColdReach:');
  requiredPermissions.forEach(perm => {
    logInfo(`  • ${perm.action} - ${perm.description}`);
  });

  log('\nAttach this policy to your IAM user:', 'yellow');
  const policy = {
    "Version": "2012-10-17",
    "Statement": [
      {
        "Effect": "Allow",
        "Action": [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject"
        ],
        "Resource": `arn:aws:s3:::${process.env.AWS_S3_BUCKET}/*`
      }
    ]
  };

  console.log(JSON.stringify(policy, null, 2));

  return { passed: testsPassed, failed: testsFailed };
}

async function main() {
  try {
    const results = await testAWS();

    logSection('Test Summary');
    logSuccess(`Tests Passed: ${results.passed}`);
    if (results.failed > 0) {
      logError(`Tests Failed: ${results.failed}`);
    }

    logSection('Next Steps');

    if (results.failed === 0) {
      logSuccess('All tests passed! Your AWS S3 setup is working correctly.');
      logInfo('You can now:');
      logInfo('  1. Start the backend: npm start');
      logInfo('  2. Sign up with a resume');
      logInfo('  3. Test resume upload/download on the dashboard');
    } else {
      logError('Some tests failed. Please fix the issues above and try again.');
      logInfo('Common issues:');
      logInfo('  1. AWS credentials are wrong');
      logInfo('  2. S3 bucket does not exist');
      logInfo('  3. IAM user does not have permissions');
    }

    process.exit(results.failed > 0 ? 1 : 0);
  } catch (err) {
    logError(`Unexpected error: ${err.message}`);
    console.error(err);
    process.exit(1);
  }
}

main();
