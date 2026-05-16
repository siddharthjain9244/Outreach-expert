import Link from 'next/link';

export default function CTA() {
  return (
    <section className="relative py-20 sm:py-32 overflow-hidden">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-600 dark:from-blue-950 dark:via-blue-900 dark:to-cyan-950"></div>

      {/* Animated elements */}
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
      <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-400 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse animation-delay-2000"></div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center z-10">
        <div className="mb-8 inline-block">
          <div className="flex items-center gap-2 px-4 py-2 bg-white bg-opacity-10 rounded-full text-white text-sm font-semibold border border-white border-opacity-30 backdrop-blur-sm">
            <span className="text-lg">🎯</span>
            <span>Get Results in Minutes</span>
          </div>
        </div>

        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-8 leading-tight">
          Start Landing Interviews Today
        </h2>

        <p className="text-lg sm:text-xl text-blue-50 mb-12 max-w-3xl mx-auto leading-relaxed">
          Join hundreds of job seekers who are already using ColdReach to land interviews. Generate personalized, data-backed cold emails that actually get responses.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Link
            href="/signup"
            className="group relative px-10 py-4 bg-white text-blue-600 font-bold text-lg rounded-xl hover:shadow-2xl hover:shadow-white/30 transition-all duration-300 text-center overflow-hidden hover:scale-105"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              <span>✨ Get Started Now</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </span>
          </Link>

          <Link
            href="#features"
            className="px-10 py-4 bg-white bg-opacity-10 text-white font-bold text-lg rounded-xl border-2 border-white hover:bg-opacity-20 transition-all duration-300 backdrop-blur-sm hover:scale-105"
          >
            ↓ See How It Works
          </Link>
        </div>

        {/* Social Proof */}
        <div className="flex flex-col sm:flex-row justify-center items-center gap-8 pt-8 border-t border-white border-opacity-20">
          <div className="text-center">
            <div className="text-3xl font-black text-white">500+</div>
            <div className="text-blue-100 text-sm">Active Users</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-black text-white">10k+</div>
            <div className="text-blue-100 text-sm">Emails Generated</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-black text-white">45%</div>
            <div className="text-blue-100 text-sm">Response Rate</div>
          </div>
        </div>
      </div>
    </section>
  );
}
