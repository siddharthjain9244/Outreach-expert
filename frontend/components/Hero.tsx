import Link from 'next/link';

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 dark:from-black dark:via-blue-950 dark:to-black py-20 sm:py-40">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse animation-delay-4000"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center z-10">
        <div className="mb-8">
          <span className="inline-block px-4 py-1 bg-blue-500 bg-opacity-20 rounded-full text-blue-300 text-sm font-semibold border border-blue-500 border-opacity-30">
            🚀 AI-Powered Outreach
          </span>
        </div>

        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black mb-6 leading-tight text-white">
          Land Your Dream Job with{' '}
          <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 bg-clip-text text-transparent">
            AI Cold Emails
          </span>
        </h1>

        <p className="text-lg sm:text-xl text-blue-100 mb-12 max-w-3xl mx-auto leading-relaxed">
          Generate personalized, data-backed recruiter emails in seconds. Our AI combines your resume, real company insights, and job details to craft emails that get responses.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Link
            href="/signup"
            className="group relative px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-lg hover:shadow-2xl hover:shadow-blue-500/50 transition-all duration-300 text-center overflow-hidden"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              Get Started Free
              <svg className="w-5 h-5 group-hover:translate-x-1 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </Link>

          <Link
            href="#features"
            className="px-8 py-4 bg-white bg-opacity-10 text-white font-semibold rounded-lg border-2 border-white border-opacity-20 hover:bg-opacity-20 hover:border-opacity-40 transition-all duration-300 text-center backdrop-blur-sm"
          >
            See How It Works
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 max-w-3xl mx-auto">
          <div className="bg-white bg-opacity-5 backdrop-blur-md border border-white border-opacity-10 rounded-lg p-6 hover:bg-opacity-10 transition">
            <div className="text-3xl font-bold text-blue-400">500+</div>
            <div className="text-blue-200 text-sm mt-2">Active Users</div>
          </div>
          <div className="bg-white bg-opacity-5 backdrop-blur-md border border-white border-opacity-10 rounded-lg p-6 hover:bg-opacity-10 transition">
            <div className="text-3xl font-bold text-cyan-400">10k+</div>
            <div className="text-blue-200 text-sm mt-2">Emails Generated</div>
          </div>
          <div className="bg-white bg-opacity-5 backdrop-blur-md border border-white border-opacity-10 rounded-lg p-6 hover:bg-opacity-10 transition">
            <div className="text-3xl font-bold text-blue-400">45%</div>
            <div className="text-blue-200 text-sm mt-2">Response Rate</div>
          </div>
        </div>
      </div>
    </section>
  );
}
