const AWS = require('aws-sdk');
const path = require('path');
require('dotenv').config();

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1',
signatureVersion: 'v4'
});

const uploadResume = async (fileBuffer, fileName, userId) => {
  const key = `resumes/${userId}/${Date.now()}-${fileName}`;

  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: getContentType(fileName),
    Metadata: {
      userId: userId.toString(),
      uploadedAt: new Date().toISOString()
    }
  };

  try {
    const result = await s3.upload(params).promise();
    return {
      key: result.Key,
      url: result.Location,
      eTag: result.ETag
    };
  } catch (err) {
    throw new Error(`S3 upload failed: ${err.message}`);
  }
};

const getResumeUrl = async (s3Key, expiresIn = 3600) => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: s3Key,
    Expires: expiresIn
  };

  try {
    // Use getSignedUrlPromise for proper v4 signature handling
    const url = await s3.getSignedUrlPromise('getObject', params);
    return url;
  } catch (err) {
    console.error('Signed URL generation error:', err);
    throw new Error(`Failed to generate signed URL: ${err.message}`);
  }
};

const deleteResume = async (s3Key) => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: s3Key
  };

  try {
    await s3.deleteObject(params).promise();
    return true;
  } catch (err) {
    throw new Error(`S3 delete failed: ${err.message}`);
  }
};

// Download resume file as buffer (for email attachment)
const downloadResumeBuffer = async (s3Key) => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: s3Key
  };

  try {
    console.log(`📥 Downloading resume from S3: ${s3Key}`);
    const data = await s3.getObject(params).promise();
    console.log(`✅ Resume downloaded successfully (${data.Body.length} bytes)`);
    return data.Body;
  } catch (err) {
    console.error(`❌ S3 download error: ${err.message}`);
    throw new Error(`Failed to download resume from S3: ${err.message}`);
  }
};

const getContentType = (fileName) => {
  const ext = path.extname(fileName).toLowerCase();
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  };
  return mimeTypes[ext] || 'application/octet-stream';
};

module.exports = { uploadResume, getResumeUrl, deleteResume, downloadResumeBuffer };
