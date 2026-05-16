# Resume Management Feature

This document explains the resume upload and viewing feature with AWS S3 storage.

## Setup Instructions

### 1. AWS S3 Configuration

1. Create an S3 bucket in AWS console
2. Set up IAM user with the following permissions:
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
         "Resource": "arn:aws:s3:::your-bucket-name/*"
       }
     ]
   }
   ```

3. Get the Access Key ID and Secret Access Key from the IAM user

### 2. Environment Variables

Add the following to your `.env` file:

```
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
```

## Database Schema

The `users` table stores resume information:

- `resume_path` - S3 URL of the resume file (or NULL if not uploaded)

The database automatically handles storing the S3 URL for each user's resume.

## API Endpoints

### 1. Sign Up with Resume
```
POST /api/auth/signup
Content-Type: multipart/form-data

Form Data:
- name: string
- email: string
- password: string
- confirmPassword: string
- targetRole: string
- resume: file (PDF, DOC, DOCX)

Response:
{
  "token": "jwt-token",
  "message": "Signup successful",
  "userId": 123
}
```

### 2. Upload/Update Resume
```
POST /api/resume/upload
Authorization: Bearer {token}
Content-Type: multipart/form-data

Form Data:
- resume: file (PDF, DOC, DOCX)

Response:
{
  "message": "Resume uploaded successfully",
  "resumeUrl": "https://s3.amazonaws.com/..."
}
```

### 3. Get My Resume
```
GET /api/resume/my-resume
Authorization: Bearer {token}

Response:
{
  "user": {
    "id": 123,
    "name": "John Doe",
    "email": "john@example.com",
    "targetRole": "Software Engineer",
    "resumeUrl": "https://s3.amazonaws.com/...",
    "signedUrl": "https://s3.amazonaws.com/...?X-Amz-Signature=..."
  }
}
```

The `signedUrl` is a temporary URL (valid for 1 hour) that can be used to download the resume.

### 4. View User's Resume (Public)
```
GET /api/resume/view/:userId

Response:
{
  "user": {
    "id": 123,
    "name": "John Doe",
    "targetRole": "Software Engineer",
    "resumeUrl": "https://s3.amazonaws.com/...",
    "signedUrl": "https://s3.amazonaws.com/...?X-Amz-Signature=..."
  }
}
```

### 5. Delete Resume
```
DELETE /api/resume/delete
Authorization: Bearer {token}

Response:
{
  "message": "Resume deleted successfully"
}
```

## Key Features

1. **S3 Storage** - Resumes stored directly in AWS S3 bucket
2. **Database Tracking** - S3 URLs stored in database for quick access
3. **File Validation** - Only PDF, DOC, and DOCX files allowed
4. **File Size Limit** - Maximum 10MB per resume
5. **Signed URLs** - Temporary URLs (1 hour expiry) for secure downloads
6. **Resume Replacement** - Old resume automatically deleted when new one uploaded
7. **User-Specific Storage** - Resumes organized by user ID in S3

## S3 Directory Structure

Resumes are stored in this structure:
```
s3://your-bucket-name/
└── resumes/
    ├── 1/
    │   ├── resume-1715760000000.pdf
    │   └── resume-1715770000000.pdf
    ├── 2/
    │   └── resume-1715770000000.docx
    └── 3/
        └── resume-1715780000000.doc
```

## How It Works

### Upload Flow
1. User uploads resume file via `/api/resume/upload` endpoint
2. File is temporarily stored in memory by multer
3. File is uploaded to S3 with unique key: `resumes/{userId}/{timestamp}-{filename}`
4. S3 URL is stored in database `users.resume_path`
5. Old resume (if exists) is deleted from S3
6. Response includes the S3 URL

### View Flow
1. User requests resume via `/api/resume/my-resume` or `/api/resume/view/:userId`
2. S3 URL is retrieved from database
3. Temporary signed URL (1 hour expiry) is generated for secure access
4. Both permanent URL and temporary signed URL are returned

## Error Handling

- Invalid file format: Returns 400 with "Only PDF, DOC, and DOCX files are allowed"
- File too large: Returns 400 with file size limit error
- Missing authentication: Returns 401 for protected endpoints
- S3 upload failure: Returns 500 with error details

## Security Considerations

1. **Signed URLs** - Temporary URLs expire after 1 hour
2. **IAM Permissions** - Use least privilege principle for S3 access
3. **File Validation** - Server-side validation of file types
4. **User Isolation** - Users can only upload/delete their own resume
5. **JWT Authentication** - Protected endpoints require valid token
