'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface ParsingLoaderProps {
  status: 'uploading' | 'parsing' | 'completed' | 'failed';
  error?: string | null;
  onRetry?: () => void;
}

const steps = [
  { title: 'Resume uploaded', icon: '📄' },
  { title: 'Parsing work history', icon: '💼' },
  { title: 'Extracting skills', icon: '🎯' },
  { title: 'Building profile', icon: '👤' }
];

export default function ParsingLoader({ status, error, onRetry }: ParsingLoaderProps) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (status === 'completed') {
      setActiveStep(steps.length);
      return;
    }

    if (status === 'uploading') {
      setActiveStep(0);
      return;
    }

    if (status === 'parsing') {
      // Animate through parsing steps
      const interval = setInterval(() => {
        setActiveStep(prev => (prev < steps.length - 1 ? prev + 1 : prev));
      }, 1500);
      return () => clearInterval(interval);
    }

    // status === 'failed' or other cases
    return;
  }, [status]);

  return (
    <div className="flex flex-col items-center justify-center min-h-96 space-y-8">
      {/* Main animation container */}
      <div className="relative w-32 h-32">
        {/* Outer rotating ring */}
        <motion.div
          className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 border-r-cyan-500"
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />

        {/* Middle pulsing ring */}
        <motion.div
          className="absolute inset-4 rounded-full border-2 border-blue-300/50"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        />

        {/* Center icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-5xl"
          >
            📄
          </motion.div>
        </div>
      </div>

      {/* Status text */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          {status === 'uploading' && 'Uploading your resume'}
          {status === 'parsing' && 'Analyzing your profile'}
          {status === 'completed' && 'Profile ready!'}
          {status === 'failed' && 'Parsing failed'}
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          {status === 'uploading' && 'We\'re uploading your resume to our secure servers'}
          {status === 'parsing' && 'Using AI to extract your experience and skills'}
          {status === 'completed' && 'Your profile has been created successfully'}
          {status === 'failed' && error}
        </p>
      </div>

      {/* Checklist */}
      <div className="w-full max-w-sm space-y-2">
        {steps.map((step, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={index <= activeStep ? { opacity: 1, x: 0 } : { opacity: 0.5, x: 0 }}
            transition={{ delay: index * 0.2 }}
            className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700"
          >
            <span className="text-2xl">{step.icon}</span>
            <span className={`flex-1 font-medium ${index <= activeStep ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
              {step.title}
            </span>
            {index < activeStep && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="text-green-500 text-xl"
              >
                ✓
              </motion.span>
            )}
            {index === activeStep && status === 'parsing' && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full"
              />
            )}
          </motion.div>
        ))}
      </div>

      {/* Error state with retry button */}
      {status === 'failed' && onRetry && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={onRetry}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-lg transition-all hover:shadow-lg"
        >
          🔄 Retry Parsing
        </motion.button>
      )}

      {/* Progress percentage */}
      <div className="text-center text-sm text-slate-500 dark:text-slate-400">
        {status === 'parsing' && `${Math.round((activeStep / steps.length) * 100)}% complete`}
        {status === 'completed' && '100% complete'}
      </div>
    </div>
  );
}
