const express = require('express');
const cors = require('cors');
require('dotenv').config();
const authRoutes = require('./routes/authRoutes');
const outreachRoutes = require('./routes/outreachRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const gmailRoutes = require('./routes/gmailRoutes');
const companyRoutes = require('./routes/companyRoutes');
const recruiterRoutes = require('./routes/recruiterRoutes');
const { googleCallback } = require('./controllers/gmailController');
const { startTokenRefreshCron } = require('./cron/tokenRefreshCron');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Public OAuth callback route — register before auth routes
app.get('/auth/google/callback', googleCallback);

app.use('/api/auth', authRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/outreach', outreachRoutes);
app.use('/api/gmail', gmailRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/recruiters', recruiterRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startTokenRefreshCron();
});
