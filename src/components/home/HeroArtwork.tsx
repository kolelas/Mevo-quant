export function HeroArtwork() {
  const candlesticks = [
    { x: 34, y: 274, h: 32, wickTop: 262, wickBot: 316, color: '#AD78FF', opacity: 0.35 },
    { x: 58, y: 262, h: 38, wickTop: 248, wickBot: 310, color: '#8755E8', opacity: 0.45 },
    { x: 82, y: 246, h: 44, wickTop: 232, wickBot: 298, color: '#AD78FF', opacity: 0.52 },
    { x: 106, y: 230, h: 40, wickTop: 214, wickBot: 280, color: '#8755E8', opacity: 0.6 },
    { x: 130, y: 212, h: 52, wickTop: 196, wickBot: 274, color: '#AD78FF', opacity: 0.68 },
    { x: 154, y: 194, h: 48, wickTop: 178, wickBot: 252, color: '#8755E8', opacity: 0.78 },
    { x: 178, y: 180, h: 54, wickTop: 162, wickBot: 244, color: '#8755E8', opacity: 0.85 },
    { x: 472, y: 112, h: 64, wickTop: 94, wickBot: 190, color: '#55D8F2', opacity: 0.72 },
    { x: 498, y: 86, h: 74, wickTop: 68, wickBot: 174, color: '#55D8F2', opacity: 0.82 },
    { x: 524, y: 62, h: 80, wickTop: 44, wickBot: 158, color: '#55D8F2', opacity: 0.9 },
    { x: 550, y: 40, h: 88, wickTop: 22, wickBot: 144, color: '#3B82F6', opacity: 0.82 },
    { x: 576, y: 24, h: 94, wickTop: 8, wickBot: 132, color: '#55D8F2', opacity: 0.72 },
  ];

  return (
    <div
      data-testid="hero-quant-artwork"
      className="relative w-full h-full min-h-[340px] lg:min-h-[400px] flex items-center justify-center overflow-hidden"
    >
      {/* Crisp violet-cyan radial light aura behind geometric wireframe bull */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 58% 48%, rgba(135, 85, 232, 0.22) 0%, rgba(85, 216, 242, 0.16) 40%, rgba(255, 255, 255, 0) 74%)',
        }}
      />

      <svg
        viewBox="0 0 620 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="MEVO QUANT geometric market momentum and ascending candlestick visualization"
        className="relative w-full max-w-[620px] h-auto select-none"
      >
        <defs>
          <linearGradient id="bullMeshGrad" x1="155" y1="60" x2="500" y2="290" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#AD78FF" />
            <stop offset="40%" stopColor="#8755E8" />
            <stop offset="72%" stopColor="#55D8F2" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id="bullCoreGrad" x1="160" y1="80" x2="475" y2="270" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#241638" />
            <stop offset="50%" stopColor="#140D24" />
            <stop offset="100%" stopColor="#0E2038" />
          </linearGradient>
          <linearGradient id="horizonGlow" x1="18" y1="308" x2="602" y2="308" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#AD78FF" stopOpacity="0" />
            <stop offset="30%" stopColor="#8755E8" stopOpacity="0.65" />
            <stop offset="68%" stopColor="#55D8F2" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#55D8F2" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle ascending market grid */}
        <g opacity="0.2" stroke="#8755E8" strokeWidth="0.75">
          <line x1="24" y1="90" x2="596" y2="90" strokeDasharray="3 6" />
          <line x1="24" y1="150" x2="596" y2="150" strokeDasharray="3 6" />
          <line x1="24" y1="210" x2="596" y2="210" strokeDasharray="3 6" />
          <line x1="24" y1="270" x2="596" y2="270" strokeDasharray="3 6" />
        </g>

        {/* Rising Candlestick Backdrop */}
        <g>
          {candlesticks.map((c, idx) => (
            <g key={idx} opacity={c.opacity}>
              <line
                x1={c.x + 6}
                y1={c.wickTop}
                x2={c.x + 6}
                y2={c.wickBot}
                stroke={c.color}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <rect
                x={c.x}
                y={c.y}
                width="12"
                height={c.h}
                rx="2.5"
                fill={c.color}
              />
            </g>
          ))}
        </g>

        {/* Momentum trajectory ribbon */}
        <path
          d="M20 304 C110 292, 175 244, 250 198 C330 148, 435 110, 598 40"
          stroke="url(#bullMeshGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.82"
        />
        <path
          d="M20 315 C120 302, 200 264, 285 218 C365 174, 465 138, 602 72"
          stroke="#55D8F2"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          opacity="0.65"
        />

        {/* Ground Horizon Beam */}
        <ellipse cx="320" cy="310" rx="230" ry="10" fill="url(#horizonGlow)" opacity="0.35" />
        <rect x="20" y="308" width="580" height="3" rx="1.5" fill="url(#horizonGlow)" />

        {/* High-Contrast Geometric Wireframe Bull */}
        <g>
          {/* Deep Midnight-Violet Core Silhouette */}
          <polygon
            points="170,132 212,86 258,84 316,68 386,76 448,116 466,164 434,202 374,206 318,218 258,212 214,186 176,158"
            fill="url(#bullCoreGrad)"
            fillOpacity="0.88"
          />

          {/* Charging Horns */}
          <path
            d="M210 92 C186 68, 176 48, 190 32 C196 52, 212 66, 232 78 Z"
            fill="#AD78FF"
            fillOpacity="0.88"
            stroke="#55D8F2"
            strokeWidth="1.5"
          />
          <path
            d="M238 82 C230 54, 240 34, 260 26 C254 48, 254 64, 262 78 Z"
            fill="#8755E8"
            fillOpacity="0.9"
            stroke="#AD78FF"
            strokeWidth="1.5"
          />

          {/* Sharp Structural Wireframe Facets */}
          <g stroke="url(#bullMeshGrad)" strokeWidth="1.45" strokeLinejoin="round">
            {/* Lowered Head & Muzzle */}
            <polygon points="154,154 198,100 226,130 182,174" fill="#241638" fillOpacity="0.86" />
            <polygon points="198,100 250,86 266,134 226,130" fill="#8755E8" fillOpacity="0.46" />
            <polygon points="182,174 226,130 266,134 238,188" fill="#140D24" fillOpacity="0.92" />
            <polygon points="154,154 182,174 166,184" fill="#AD78FF" fillOpacity="0.6" />

            {/* Muscular Shoulder Crest */}
            <polygon points="250,86 318,68 326,138 266,134" fill="#8755E8" fillOpacity="0.52" />
            <polygon points="266,134 326,138 296,204 238,188" fill="#1D1235" fillOpacity="0.88" />
            <polygon points="250,86 292,108 266,134" fill="#AD78FF" fillOpacity="0.45" />

            {/* Ribcage & Back */}
            <polygon points="318,68 388,76 394,148 326,138" fill="#152342" fillOpacity="0.86" />
            <polygon points="326,138 394,148 370,204 296,204" fill="#10182B" fillOpacity="0.92" />

            {/* Hindquarters */}
            <polygon points="388,76 448,116 438,176 394,148" fill="#55D8F2" fillOpacity="0.34" />
            <polygon points="394,148 438,176 416,216 370,204" fill="#1B1E3C" fillOpacity="0.88" />

            {/* Dynamic Charging Forelegs */}
            <polygon points="238,188 268,202 220,280 202,272" fill="#241638" fillOpacity="0.88" />
            <polygon points="296,204 322,204 358,290 334,294" fill="#132544" fillOpacity="0.88" />

            {/* Hindlegs */}
            <polygon points="374,204 402,210 388,292 366,288" fill="#1E1438" fillOpacity="0.88" />
            <polygon points="416,216 442,196 494,296 470,300" fill="#153252" fillOpacity="0.86" />

            {/* Dynamic Tail */}
            <path
              d="M448 116 C484 112, 516 132, 540 162"
              stroke="#55D8F2"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>

          {/* Eye Highlight & Luminous Vertex Nodes */}
          <circle cx="192" cy="134" r="3" fill="#55D8F2" />
          <g fill="#55D8F2">
            <circle cx="198" cy="100" r="2.8" fill="#AD78FF" />
            <circle cx="250" cy="86" r="3" fill="#AD78FF" />
            <circle cx="318" cy="68" r="3.2" />
            <circle cx="388" cy="76" r="3.2" />
            <circle cx="448" cy="116" r="2.8" />
            <circle cx="326" cy="138" r="2.8" />
            <circle cx="394" cy="148" r="2.8" />
            <circle cx="266" cy="134" r="2.8" fill="#AD78FF" />
            <circle cx="154" cy="154" r="2.8" fill="#AD78FF" />
          </g>
        </g>
      </svg>
    </div>
  );
}

