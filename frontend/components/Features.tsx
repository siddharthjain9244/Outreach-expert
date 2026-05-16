export default function Features() {
  const features = [
    {
      title: 'Smart Scraping',
      description: 'Automatically extract job details from any job URL in seconds',
      icon: '🔗',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      title: 'Company Insights',
      description: 'Get real-time company news and latest updates integrated into your emails',
      icon: '📰',
      color: 'from-purple-500 to-pink-500'
    },
    {
      title: 'AI Generation',
      description: 'Generate personalized, professional emails powered by GPT-4',
      icon: '✨',
      color: 'from-green-500 to-emerald-500'
    },
    {
      title: 'History Tracking',
      description: 'Keep a complete record of all your outreach attempts',
      icon: '📊',
      color: 'from-orange-500 to-yellow-500'
    },
    {
      title: 'One-Click Copy',
      description: 'Copy your generated email with one click, ready to send',
      icon: '📋',
      color: 'from-indigo-500 to-blue-500'
    },
    {
      title: 'Unlimited Regenerate',
      description: 'Get alternative email versions with a single click',
      icon: '🔄',
      color: 'from-rose-500 to-red-500'
    }
  ];

  return (
    <section id="features" className="relative py-20 sm:py-32 bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900 overflow-hidden">
      <div className="absolute inset-0 bg-grid-slate-100 dark:bg-grid-slate-800 opacity-50"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl font-black mb-4 bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">
            Powerful Features
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Everything you need to land your next job with intelligent cold outreach powered by AI
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group relative h-full p-8 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 overflow-hidden"
            >
              {/* Gradient background on hover */}
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>

              <div className="relative z-10">
                {/* Icon */}
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  {feature.icon}
                </div>

                {/* Title & Description */}
                <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                  {feature.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feature.description}
                </p>

                {/* Bottom accent line */}
                <div className={`absolute bottom-0 left-0 h-1 bg-gradient-to-r ${feature.color} w-0 group-hover:w-full transition-all duration-300`}></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
