'use client';

interface ProgressStepperProps {
  currentStep: number; // 1-4
}

export default function ProgressStepper({ currentStep }: ProgressStepperProps) {
  const steps = [
    { number: 1, title: 'Upload Resume' },
    { number: 2, title: 'Parse Resume' },
    { number: 3, title: 'Review Profile' },
    { number: 4, title: 'Start Outreach' }
  ];

  return (
    <div className="w-full max-w-2xl mx-auto px-4 mb-8">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center flex-1">
            {/* Step circle */}
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                step.number < currentStep
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white'
                  : step.number === currentStep
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white ring-4 ring-blue-300/50 dark:ring-blue-500/30'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {step.number < currentStep ? '✓' : step.number}
            </div>

            {/* Step title */}
            <div className="ml-3">
              <p
                className={`text-sm font-semibold transition-colors ${
                  step.number <= currentStep
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {step.title}
              </p>
            </div>

            {/* Connector line */}
            {index < steps.length - 1 && (
              <div
                className={`flex-1 h-1 mx-4 rounded-full transition-all ${
                  step.number < currentStep
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500'
                    : 'bg-slate-200 dark:bg-slate-700'
                }`}
              ></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
