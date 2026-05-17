'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { gmailApi } from '@/lib/api';
import { motion } from 'framer-motion';

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const STEPS = [
  { number: 1, title: 'Create Cloud Project', description: 'Set up Google Cloud project' },
  { number: 2, title: 'Enable Gmail API', description: 'Activate the Gmail API' },
  { number: 3, title: 'Create Credentials', description: 'Generate OAuth 2.0 client' },
  { number: 4, title: 'Add Redirect URI', description: 'Register the callback URL' },
  { number: 5, title: 'Enable Scopes', description: 'Add required OAuth scopes' },
  { number: 6, title: 'Paste Credentials', description: 'Enter your client ID & secret' },
  { number: 7, title: 'Authorize Gmail', description: 'Connect your Gmail account' },
];

const REQUIRED_SCOPES = [
  { scope: 'https://www.googleapis.com/auth/gmail.compose', description: 'Send emails' },
  { scope: 'https://www.googleapis.com/auth/gmail.modify', description: 'Manage emails' },
  { scope: 'https://www.googleapis.com/auth/userinfo.email', description: 'Access email address' },
];

export default function GmailSetupPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [authUrl, setAuthUrl] = useState('');
  const [gmailStatus, setGmailStatus] = useState<{
    connected: boolean;
    gmailEmail?: string;
    hasCredentials?: boolean;
    accessTokenExpiresAt?: string;
    refreshTokenExpiresAt?: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Check auth and existing Gmail connection
  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login');
      } else if (!user.onboarding_completed) {
        router.push('/onboarding');
      }
    }
  }, [user, loading, router]);

  // Fetch Gmail status on mount
  useEffect(() => {
    if (user) {
      fetchGmailStatus();
    }
  }, [user]);

  const fetchGmailStatus = async () => {
    try {
      const { data } = await gmailApi.getStatus();
      setGmailStatus(data);

      // If already connected, jump to step 7
      if (data.connected) {
        setCurrentStep(7);
      } else if (data.hasCredentials) {
        // If credentials saved but not connected, jump to step 6
        setCurrentStep(6);
      }
    } catch (err) {
      console.error('Error fetching Gmail status:', err);
    }
  };

  const handleSaveConfig = async () => {
    if (!clientId.trim() || !clientSecret.trim()) {
      setError('Please enter both Client ID and Client Secret');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await gmailApi.saveConfig({ clientId, clientSecret });
      setSuccess('Credentials saved successfully!');

      // Fetch auth URL
      const { data } = await gmailApi.getAuthUrl();
      setAuthUrl(data.authUrl);

      // Move to step 7
      setTimeout(() => setCurrentStep(7), 1000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthorizeGmail = () => {
    if (authUrl) {
      window.location.href = authUrl;
    }
  };

  const handleDeleteIntegration = async () => {
    if (!confirm('Are you sure you want to delete this Gmail integration? This cannot be undone.')) {
      return;
    }

    setDeleting(true);
    setError('');

    try {
      await gmailApi.deleteIntegration();
      setSuccess('Gmail integration deleted successfully');
      setGmailStatus(null);
      setCurrentStep(1);
      setClientId('');
      setClientSecret('');
      setAuthUrl('');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete integration');
    } finally {
      setDeleting(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Decorative elements */}
      <div className="fixed top-0 left-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
      <div className="fixed bottom-0 right-0 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10" style={{ animationDelay: '2s' }}></div>

      <div className="relative z-10 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          {/* Current Integration Display */}
          {gmailStatus?.connected && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <div className="backdrop-blur-xl bg-emerald-50/40 dark:bg-emerald-950/30 border-2 border-emerald-200 dark:border-emerald-700 rounded-2xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="text-3xl">✅</div>
                    <div>
                      <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-100 mb-2">
                        Gmail Connected
                      </h2>
                      <div className="space-y-2 text-emerald-800 dark:text-emerald-200">
                        <p><strong>Email:</strong> {gmailStatus.gmailEmail}</p>
                        {gmailStatus.accessTokenExpiresAt && (
                          <p><strong>Access Token Expires:</strong> {new Date(gmailStatus.accessTokenExpiresAt).toLocaleString()}</p>
                        )}
                        {gmailStatus.refreshTokenExpiresAt && (
                          <p><strong>Session Valid Until:</strong> {new Date(gmailStatus.refreshTokenExpiresAt).toLocaleString()}</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleDeleteIntegration}
                    disabled={deleting}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-bold rounded-lg transition-all whitespace-nowrap"
                  >
                    {deleting ? 'Deleting...' : '🗑️ Delete Integration'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sticky Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-8 space-y-2">
                <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                  Setup Steps
                </h3>
                {STEPS.map((step) => {
                  const isActive = currentStep === step.number;
                  const isCompleted = currentStep > step.number;

                  return (
                    <motion.button
                      key={step.number}
                      onClick={() => setCurrentStep(step.number as Step)}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: step.number * 0.05 }}
                      className={`w-full text-left flex items-center gap-3 p-3 rounded-xl transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-600/20 to-cyan-600/20 border border-blue-500/30 text-white'
                          : isCompleted
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-slate-400 hover:text-slate-300 hover:bg-slate-700/30'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          isCompleted
                            ? 'bg-green-600 text-white'
                            : isActive
                            ? 'bg-gradient-to-br from-blue-600 to-cyan-600 text-white'
                            : 'bg-slate-600'
                        }`}
                      >
                        {isCompleted ? '✓' : step.number}
                      </div>
                      <div>
                        <p className="font-semibold text-xs">{step.title}</p>
                        <p className="text-xs opacity-70">{step.description}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                className="backdrop-blur-xl bg-white/80 dark:bg-slate-800/80 border border-white/20 dark:border-slate-700/50 rounded-2xl p-8 shadow-2xl"
              >
                {/* Error Banner */}
                {error && (
                  <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-red-900 dark:text-red-300 font-semibold flex items-center gap-2">
                      <span>❌</span>
                      {error}
                    </p>
                  </div>
                )}

                {/* Success Banner */}
                {success && (
                  <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                    <p className="text-emerald-900 dark:text-emerald-300 font-semibold flex items-center gap-2">
                      <span>✅</span>
                      {success}
                    </p>
                  </div>
                )}

                {/* Step 1: Create Project */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Create a Google Cloud Project
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400">
                        First, you'll need to create a new Google Cloud project to set up OAuth credentials.
                      </p>
                    </div>

                    <div className="space-y-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
                      <h3 className="font-bold text-blue-900 dark:text-blue-100 flex items-center gap-2">
                        <span>📋</span> Steps:
                      </h3>
                      <ol className="list-decimal list-inside space-y-2 text-blue-800 dark:text-blue-200 text-sm">
                        <li>Go to <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="font-bold underline">Google Cloud Console</a></li>
                        <li>Click "Select a project" → "New Project"</li>
                        <li>Name it "ColdReach Gmail" (or any name you prefer)</li>
                        <li>Click "Create"</li>
                        <li>Wait for the project to be created (1-2 minutes)</li>
                      </ol>
                    </div>

                    <button
                      onClick={() => setCurrentStep(2)}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
                    >
                      Next: Enable Gmail API →
                    </button>
                  </div>
                )}

                {/* Step 2: Enable Gmail API */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Enable the Gmail API
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400">
                        Next, enable the Gmail API for your project.
                      </p>
                    </div>

                    <div className="space-y-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
                      <h3 className="font-bold text-blue-900 dark:text-blue-100 flex items-center gap-2">
                        <span>📋</span> Steps:
                      </h3>
                      <ol className="list-decimal list-inside space-y-2 text-blue-800 dark:text-blue-200 text-sm">
                        <li>In the Google Cloud Console, go to "APIs & Services" → "Library"</li>
                        <li>Search for "Gmail API"</li>
                        <li>Click on it and press "Enable"</li>
                        <li>Wait for it to enable (a few seconds)</li>
                      </ol>
                    </div>

                    <button
                      onClick={() => setCurrentStep(3)}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
                    >
                      Next: Create Credentials →
                    </button>
                  </div>
                )}

                {/* Step 3: Create Credentials */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Create OAuth 2.0 Credentials
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400">
                        Create OAuth 2.0 Client ID credentials for your application.
                      </p>
                    </div>

                    <div className="space-y-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
                      <h3 className="font-bold text-blue-900 dark:text-blue-100 flex items-center gap-2">
                        <span>📋</span> Steps:
                      </h3>
                      <ol className="list-decimal list-inside space-y-2 text-blue-800 dark:text-blue-200 text-sm">
                        <li>In the console, go to "APIs & Services" → "Credentials"</li>
                        <li>Click "Create Credentials" → "OAuth client ID"</li>
                        <li>You'll be prompted to "Configure OAuth consent screen"</li>
                        <li>Choose "External" user type and click "Create"</li>
                        <li>Fill in the required fields (App name, User support email, etc.)</li>
                        <li>Save and continue</li>
                      </ol>
                    </div>

                    <button
                      onClick={() => setCurrentStep(4)}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
                    >
                      Next: Add Redirect URI →
                    </button>
                  </div>
                )}

                {/* Step 4: Add Redirect URI */}
                {currentStep === 4 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Add Redirect URI
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400">
                        Register the callback URL that Google will redirect to after authentication.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-4 border border-slate-300 dark:border-slate-600">
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Your Redirect URI:</p>
                        <div className="flex gap-2 items-center">
                          <code className="flex-1 text-sm text-slate-900 dark:text-white font-mono break-all bg-white dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-600">
                            {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/auth/google/callback
                          </code>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(
                                (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/auth/google/callback'
                              );
                            }}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-all whitespace-nowrap"
                          >
                            Copy
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
                        <h3 className="font-bold text-blue-900 dark:text-blue-100 flex items-center gap-2">
                          <span>📋</span> Steps:
                        </h3>
                        <ol className="list-decimal list-inside space-y-2 text-blue-800 dark:text-blue-200 text-sm">
                          <li>In "Credentials", click on your OAuth app to edit it</li>
                          <li>Under "Authorized redirect URIs", click "Add URI"</li>
                          <li>Paste the URL above</li>
                          <li>Click "Save"</li>
                        </ol>
                      </div>
                    </div>

                    <button
                      onClick={() => setCurrentStep(5)}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
                    >
                      Next: Enable Scopes →
                    </button>
                  </div>
                )}

                {/* Step 5: Enable Scopes */}
                {currentStep === 5 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Enable Required Scopes
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400">
                        Add these permissions to allow ColdReach to send emails on your behalf.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {REQUIRED_SCOPES.map((item, idx) => (
                        <div key={idx} className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4">
                          <p className="font-mono text-sm text-emerald-900 dark:text-emerald-100 font-bold break-all mb-1">
                            {item.scope}
                          </p>
                          <p className="text-sm text-emerald-800 dark:text-emerald-200">
                            {item.description}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
                      <h3 className="font-bold text-blue-900 dark:text-blue-100 flex items-center gap-2">
                        <span>📋</span> Steps:
                      </h3>
                      <ol className="list-decimal list-inside space-y-2 text-blue-800 dark:text-blue-200 text-sm">
                        <li>In the Google Cloud Console, go to "OAuth consent screen"</li>
                        <li>Click "Edit App" and go to "Scopes"</li>
                        <li>Click "Add or Remove Scopes"</li>
                        <li>Search for and add each scope above</li>
                        <li>Save and continue</li>
                      </ol>
                    </div>

                    <button
                      onClick={() => setCurrentStep(6)}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold rounded-lg hover:shadow-lg transition-all"
                    >
                      Next: Paste Credentials →
                    </button>
                  </div>
                )}

                {/* Step 6: Paste Credentials */}
                {currentStep === 6 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Enter Your Credentials
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400">
                        Copy your Client ID and Client Secret from the Google Cloud Console and paste them below.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                          Client ID
                        </label>
                        <input
                          type="text"
                          value={clientId}
                          onChange={(e) => setClientId(e.target.value)}
                          placeholder="your-client-id.apps.googleusercontent.com"
                          className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg
                                   bg-white dark:bg-slate-700 text-slate-900 dark:text-white
                                   focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                          Client Secret
                        </label>
                        <input
                          type="password"
                          value={clientSecret}
                          onChange={(e) => setClientSecret(e.target.value)}
                          placeholder="your-client-secret"
                          className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg
                                   bg-white dark:bg-slate-700 text-slate-900 dark:text-white
                                   focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleSaveConfig}
                      disabled={isLoading || !clientId || !clientSecret}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 disabled:from-slate-400 disabled:to-slate-400 text-white font-bold rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          Saving...
                        </>
                      ) : (
                        'Next: Authorize Gmail →'
                      )}
                    </button>
                  </div>
                )}

                {/* Step 7: Authorize Gmail */}
                {currentStep === 7 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        Authorize Gmail Access
                      </h2>
                      <p className="text-slate-600 dark:text-slate-400">
                        Click the button below to authorize ColdReach to access your Gmail account.
                      </p>
                    </div>

                    <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-6">
                      <p className="text-amber-900 dark:text-amber-200 text-sm">
                        You'll be redirected to Google's login page. After you authorize, you'll be redirected back to ColdReach.
                      </p>
                    </div>

                    <button
                      onClick={handleAuthorizeGmail}
                      disabled={!authUrl}
                      className="w-full py-4 bg-gradient-to-r from-emerald-600 to-green-600 disabled:from-slate-400 disabled:to-slate-400 text-white font-bold rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                    >
                      🔐 Authorize Gmail Now
                    </button>

                    {gmailStatus?.connected && (
                      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                        <p className="text-emerald-900 dark:text-emerald-300 font-semibold">
                          ✅ Gmail already connected as {gmailStatus.gmailEmail}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
