import { useState } from 'react';

export function HeroArtwork() {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      data-testid="hero-quant-artwork"
      className="relative w-full h-full min-h-[280px] sm:min-h-[340px] lg:min-h-[390px] flex items-center justify-end overflow-hidden bg-white"
    >
      {!imageError ? (
        <div className="relative w-full h-full flex items-center justify-center lg:justify-end">
          <svg
            viewBox="358 58 656 276"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="MEVO QUANT luminous wireframe bull and ascending candlestick market theme"
            className="w-full h-auto scale-[1.06] lg:scale-[1.1] origin-right select-none"
          >
            <defs>
              <linearGradient id="heroFadeLeft" x1="358" y1="0" x2="495" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.88" />
                <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="heroFadeTop" x1="0" y1="58" x2="0" y2="112" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="heroFadeBottom" x1="0" y1="292" x2="0" y2="334" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="heroFadeRight" x1="972" y1="0" x2="1014" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>
            </defs>

            <image
              href="/assets/aistudio/1797011238983_18a272bd.png"
              x="0"
              y="0"
              width="1024"
              height="978"
              preserveAspectRatio="none"
              onError={() => setImageError(true)}
            />

            {/* Smooth radial-like edge feathering into pure #FFFFFF background */}
            <rect x="358" y="58" width="138" height="276" fill="url(#heroFadeLeft)" />
            <rect x="358" y="58" width="656" height="54" fill="url(#heroFadeTop)" />
            <rect x="358" y="292" width="656" height="42" fill="url(#heroFadeBottom)" />
            <rect x="972" y="58" width="42" height="276" fill="url(#heroFadeRight)" />
          </svg>
        </div>
      ) : (
        <div className="w-full h-[320px] rounded-2xl bg-gradient-to-br from-[#F5F3F8] via-white to-[#55D8F2]/15 border border-[#8755E8]/20 flex items-center justify-center">
          <span className="font-display text-sm font-semibold text-[#241638]">
            MEVO QUANT Market Architecture
          </span>
        </div>
      )}
    </div>
  );
}


