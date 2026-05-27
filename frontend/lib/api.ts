import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('coldreach_token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  signup: (data: FormData) => apiClient.post('/api/auth/signup', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  login: (email: string, password: string) =>
    apiClient.post('/api/auth/login', { email, password }),
  getMe: () => apiClient.get('/api/auth/me'),
  completeOnboarding: () => apiClient.post('/api/auth/complete-onboarding', {})
};

export const companyApi = {
  getAll: () => apiClient.get('/api/companies'),
  getById: (id: number) => apiClient.get(`/api/companies/${id}`),
  getJobs: (id: number) => apiClient.get(`/api/companies/${id}/jobs`),
  getJobWorkspace: (companyId: number, jobId: number) =>
    apiClient.get(`/api/companies/${companyId}/jobs/${jobId}/workspace`)
};

export const recruiterApi = {
  list: (companyId: number, excludeOutreachId?: number) =>
    apiClient.get('/api/recruiters', { params: { companyId, excludeOutreachId } }),
  create: (data: { name: string; email?: string; linkedin_url?: string; title?: string; notes?: string; company_id: number }) =>
    apiClient.post('/api/recruiters', data),
  update: (id: number, data: Partial<{ name: string; email?: string; linkedin_url?: string; title?: string; notes?: string }>) =>
    apiClient.put(`/api/recruiters/${id}`, data),
  delete: (id: number) => apiClient.delete(`/api/recruiters/${id}`),
  link: (data: { outreach_id: number; recruiter_id: number }) =>
    apiClient.post('/api/recruiters/link', data),
  unlink: (data: { outreach_id: number; recruiter_id: number }) =>
    apiClient.delete('/api/recruiters/unlink', { data }),
  getHistory: (recruiterId: number, outreachId: number) =>
    apiClient.get(`/api/recruiters/${recruiterId}/outreach/${outreachId}/history`)
};

export const outreachApi = {
  generate: (data: { jobUrl?: string; jobDescription?: string; targetRole: string }) =>
    apiClient.post('/api/outreach/generate', data),
  regenerate: (id: number) =>
    apiClient.post(`/api/outreach/regenerate/${id}`, {}),
  getHistory: () => apiClient.get('/api/outreach/history'),
  getDetail: (id: number) => apiClient.get(`/api/outreach/history/${id}`),
  delete: (id: number) => apiClient.delete(`/api/outreach/history/${id}`),
  updateEmail: (id: number, data: { emailSubject: string; emailBody: string }) =>
    apiClient.put(`/api/outreach/history/${id}`, data),
  getVersions: (id: number) => apiClient.get(`/api/outreach/history/${id}/versions`),
  restoreVersion: (id: number, versionId: number) =>
    apiClient.post(`/api/outreach/history/${id}/restore/${versionId}`, {}),
  getEvents: (id: number) => apiClient.get(`/api/outreach/history/${id}/events`)
};

export const resumeApi = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('resume', file);
    return apiClient.post('/api/resume/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  getMyResume: () => apiClient.get('/api/resume/my-resume'),
  viewResume: (userId: number) => apiClient.get(`/api/resume/view/${userId}`),
  deleteResume: () => apiClient.delete('/api/resume/delete'),
  // Resume profile management
  getProfile: () => apiClient.get('/api/resume/profile'),
  getProfileStatus: () => apiClient.get('/api/resume/profile/status'),
  updateProfile: (data: any) => apiClient.put('/api/resume/profile', data),
  reparseResume: () => apiClient.post('/api/resume/reparse', {}),
  uploadNewResume: (file: File) => {
    const formData = new FormData();
    formData.append('resume', file);
    return apiClient.post('/api/resume/upload-new', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

export const gmailApi = {
  saveConfig: (data: { clientId: string; clientSecret: string }) =>
    apiClient.post('/api/gmail/save-config', data),

  getAuthUrl: () =>
    apiClient.get<{ authUrl: string }>('/api/gmail/auth-url'),

  getStatus: () =>
    apiClient.get<{
      connected: boolean;
      gmailEmail?: string;
      accessTokenExpiresAt?: string;
      refreshTokenExpiresAt?: string;
      hasCredentials: boolean;
    }>('/api/gmail/status'),

  sendEmail: (data: { to: string; subject: string; body: string; outreachId?: number }) =>
    apiClient.post('/api/gmail/send', data),

  deleteIntegration: () =>
    apiClient.post('/api/gmail/delete', {}),
};

export default apiClient;
