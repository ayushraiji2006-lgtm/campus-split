function AuthHero() {
  return (
    <div className="hidden md:flex md:w-1/2 bg-navy text-cream flex-col justify-start pt-12 px-16 relative overflow-hidden">

      {/* Grid pattern background */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#3A4A75" strokeWidth="1" opacity="0.3" />
          </pattern>
          <radialGradient id="glowSpot" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E8935C" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#E8935C" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="cornerGlow" cx="0%" cy="100%" r="70%">
            <stop offset="0%" stopColor="#E8935C" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#E8935C" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="100%" height="100%" fill="url(#grid)" />

        {/* Bottom-left warm glow */}
        <rect width="100%" height="100%" fill="url(#cornerGlow)" />

        {/* Sparkle/glow points */}
        <circle cx="88%" cy="58%" r="60" fill="url(#glowSpot)" />
        <circle cx="88%" cy="58%" r="3" fill="#F0B478" />

        <circle cx="30%" cy="90%" r="45" fill="url(#glowSpot)" />
        <circle cx="30%" cy="90%" r="2.5" fill="#F0B478" />
      </svg>

      {/* Foreground content */}
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-12">
          <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center text-xl">
            🧾
          </div>
          <span className="font-serif text-xl font-semibold">Campus Split</span>
        </div>

        <p className="text-accent text-sm tracking-widest uppercase mb-4 font-sans">
          Stay fair, stay friends
        </p>

        <h1 className="font-serif text-5xl font-bold leading-tight mb-6">
          Know the split.<br />
          <span className="text-accent">Enjoy the moment.</span>
        </h1>

        <p className="text-gray-300 font-sans max-w-sm">
          Keeping every shared expense clear and simple.
        </p>
      </div>
    </div>
  )
}

export default AuthHero