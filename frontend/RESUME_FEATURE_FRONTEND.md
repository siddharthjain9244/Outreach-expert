# ColdReach Frontend - Resume Feature Documentation

## Overview

The frontend has been updated to support S3-based resume storage with a user-friendly interface for uploading, viewing, and managing resumes.

## New Components

### 1. **ResumeCard Component** (`components/ResumeCard.tsx`)

A reusable component for displaying and managing user resumes.

**Props:**
- `resumeUrl?: string` - The S3 URL of the uploaded resume
- `signedUrl?: string` - Temporary signed URL for downloading
- `onResumeUpdated?: () => void` - Callback when resume is updated

**Features:**
- View resume status
- Upload new resume with drag-and-drop support
- Replace existing resume
- Delete resume with confirmation
- Download resume (opens in new tab)
- Error handling and loading states
- Modal dialog for upload

**Usage:**
```tsx
<ResumeCard
  resumeUrl={user.resumeUrl}
  signedUrl={user.signedUrl}
  onResumeUpdated={refreshUserData}
/>
```

## Updated Pages

### 1. **Dashboard Page** (`app/dashboard/page.tsx`)

**Changes:**
- Added resume data fetching with `resumeApi.getMyResume()`
- Integrated ResumeCard component to display resume
- Added resume loading state
- Resume appears after welcome section and before outreach history

**New State:**
```tsx
const [resumeData, setResumeData] = useState<any>(null);
const [resumeLoading, setResumeLoading] = useState(true);
```

**Functionality:**
- Fetch resume on page load
- Refresh resume data when user updates/deletes resume
- Display resume management UI
- Error handling for failed requests

### 2. **Public Profile Page** (`app/profile/[userId]/page.tsx`)

New page for viewing other users' resumes publicly.

**Route:** `/profile/[userId]`

**Features:**
- Display user profile with name and target role
- Show resume availability
- Download resume button
- Security info about temporary download links
- Beautiful design with decorative elements
- Error handling for non-existent profiles
- Loading state while fetching

**Usage:**
Users can share their profile URL: `https://yoursite.com/profile/123`

## Updated API Client

### New Resume API Methods (`lib/api.ts`)

Added `resumeApi` object with the following methods:

```ts
resumeApi = {
  upload: (file: File) => Promise,
  getMyResume: () => Promise,
  viewResume: (userId: number) => Promise,
  deleteResume: () => Promise
}
```

**Methods:**

#### `resumeApi.upload(file)`
- **Purpose:** Upload a new resume
- **Param:** `file` - File object from input
- **Returns:** Promise with upload response
- **Auth:** Required (Bearer token)

```ts
const file = inputElement.files[0];
await resumeApi.upload(file);
```

#### `resumeApi.getMyResume()`
- **Purpose:** Get current user's resume
- **Returns:** Promise with user and resume data
- **Auth:** Required (Bearer token)
- **Response:**
  ```ts
  {
    user: {
      id: number,
      name: string,
      email: string,
      targetRole: string,
      resumeUrl: string,
      signedUrl: string
    }
  }
  ```

#### `resumeApi.viewResume(userId)`
- **Purpose:** View another user's resume
- **Param:** `userId` - Target user ID
- **Returns:** Promise with user resume data
- **Auth:** Not required (public endpoint)

#### `resumeApi.deleteResume()`
- **Purpose:** Delete current user's resume
- **Returns:** Promise with success message
- **Auth:** Required (Bearer token)

## Updated Context

### AuthContext Updates (`context/AuthContext.tsx`)

Extended User interface to include resume fields:

```ts
interface User {
  id?: number;
  name?: string;
  email: string;
  target_role?: string;
  resume_path?: string;
  resumeUrl?: string;           // S3 URL
  signedUrl?: string;           // Temporary download URL
}
```

## File Changes Summary

### New Files
- `components/ResumeCard.tsx` - Resume management component
- `app/profile/[userId]/page.tsx` - Public profile page
- `RESUME_FEATURE_FRONTEND.md` - This documentation

### Modified Files
- `lib/api.ts` - Added resumeApi object
- `context/AuthContext.tsx` - Extended User interface
- `app/dashboard/page.tsx` - Added resume section

## User Workflows

### Upload Resume (Signup)

1. User fills signup form
2. Selects resume file (PDF, DOC, DOCX)
3. Submits form
4. Backend uploads to S3 and returns URL
5. User redirected to dashboard

### Upload/Update Resume (Dashboard)

1. User views dashboard
2. Resume card displays status
3. User clicks "Upload Resume" or "Replace"
4. Modal dialog opens
5. User selects file and confirms
6. File uploaded to S3
7. Old resume deleted (if exists)
8. UI updates with new resume

### Download Resume

1. User clicks "Download" button
2. Opens signed URL in new tab
3. Browser downloads resume file
4. Link expires after 1 hour

### View Other User's Resume

1. Navigate to `/profile/123` (or share link)
2. See user's profile info
3. Click "Download Resume"
4. Opens signed URL in new tab

### Delete Resume

1. User clicks "Delete" button
2. Confirmation dialog appears
3. User confirms deletion
4. Resume deleted from S3
5. UI updates to empty state

## Styling & Design

### Tailwind Classes Used
- Gradients: `from-blue-600 to-cyan-600`
- Dark mode: `dark:bg-slate-800`
- Animations: `animate-spin`, `animate-pulse`
- Shadows: `shadow-2xl`, `shadow-lg`
- Transitions: `transition-all`, `duration-200`

### Component Colors
- Primary: Blue to Cyan gradient
- Success: Green (`✓`)
- Error: Red with warning icon
- Neutral: Slate colors
- Backgrounds: Gradient with decorative orbs

## Error Handling

All resume operations include error handling:

```ts
try {
  await resumeApi.upload(file);
} catch (err: any) {
  const errorMsg = err.response?.data?.error || 'Failed to upload';
  setError(errorMsg);
}
```

**Common Errors:**
- "Only PDF, DOC, and DOCX files are allowed"
- "File size exceeds 10MB limit"
- "Failed to upload resume"
- "User not found"
- "Resume already exists"

## Performance Considerations

1. **Lazy Loading:** Resume data fetched separately from auth
2. **Signed URLs:** 1-hour expiry for security
3. **File Size:** Limited to 10MB per file
4. **Modal Dialog:** Upload modal rendered on-demand
5. **Error Recovery:** Failed uploads don't block user flow

## Security Features

1. **Authentication:** Resume endpoints require JWT token
2. **Signed URLs:** Temporary download links with expiry
3. **File Validation:** Type and size checks on frontend + backend
4. **CORS:** API calls validated by CORS middleware
5. **User Isolation:** Users can only upload/delete their own resume
6. **S3 Security:** Resumes stored with user ID isolation

## Browser Compatibility

- Modern browsers (Chrome, Firefox, Safari, Edge)
- File input with accept attribute
- FormData API for multipart uploads
- Fetch/Axios for HTTP requests
- CSS Grid and Flexbox for layouts

## Testing the Feature

### 1. Local Testing

```bash
# Terminal 1 - Backend
cd backend && npm start

# Terminal 2 - Frontend
cd frontend && npm run dev
```

### 2. Test Signup with Resume
1. Go to http://localhost:3000
2. Click "Sign Up"
3. Fill form with test data
4. Upload a PDF resume
5. Should be redirected to dashboard

### 3. Test Dashboard Resume Section
1. Go to dashboard
2. See resume card
3. Click "Download" - should open signed URL
4. Click "Replace" - upload new resume
5. Verify old resume deleted

### 4. Test Public Profile
1. Note the userId (from login response or DB)
2. Go to http://localhost:3000/profile/[userId]
3. Should see user's profile
4. Click download to view their resume

### 5. Test Delete
1. Click "Delete" in dashboard
2. Confirm deletion
3. Resume card shows empty state
4. Can upload again

## Troubleshooting

### Resume Not Showing on Dashboard
- Check network tab in DevTools
- Verify JWT token in localStorage
- Check backend logs for API errors
- Ensure resumeApi.getMyResume() returns data

### Download Link Not Working
- Signed URL might have expired
- Try refreshing dashboard
- Check AWS S3 credentials in backend
- Verify CORS settings

### Upload Failing
- Check file size (max 10MB)
- Check file format (PDF, DOC, DOCX)
- Check AWS S3 bucket permissions
- Check backend logs for S3 errors

### Public Profile Not Loading
- Verify correct userId in URL
- Check user exists in database
- Verify resume was uploaded for that user
- Check network tab for API response

## Future Enhancements

1. **Multiple Resumes:** Allow users to upload multiple resume versions
2. **Resume Preview:** Show PDF preview before downloading
3. **Resume Analytics:** Track resume downloads and views
4. **Resume Versioning:** Keep history of uploaded resumes
5. **Resume Templates:** Suggest resume improvements
6. **LinkedIn Import:** Import resume from LinkedIn
7. **Resume Rating:** Allow users to rate/feedback on resumes
8. **Bulk Sharing:** Share resume with multiple recruiters

## Code Examples

### Upload Resume from Component
```tsx
const handleResumeUpload = async (file: File) => {
  try {
    const response = await resumeApi.upload(file);
    console.log('Resume uploaded:', response.data.resumeUrl);
    // Refresh resume data
    await fetchResumeData();
  } catch (error) {
    console.error('Upload failed:', error);
  }
};
```

### Fetch User with Resume
```tsx
useEffect(() => {
  const fetchData = async () => {
    const { data } = await resumeApi.getMyResume();
    setUser(data.user);
    setResumeUrl(data.user.signedUrl);
  };
  fetchData();
}, []);
```

### Share Resume Link
```tsx
const shareLink = `${window.location.origin}/profile/${userId}`;
// Copy to clipboard or share via social
```

## Support

For issues or questions about the resume feature, check:
- Backend RESUME_FEATURE.md
- AWS S3 configuration
- JWT token validity
- Browser console for errors
- Network tab for API responses
