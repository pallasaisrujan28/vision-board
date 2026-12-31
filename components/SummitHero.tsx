import React from 'react';

const DARK = '#150a0e';
const GOLD = '#ffc53d';

interface SummitHeroProps {
  year: number;
  children: React.ReactNode;
}

export const SummitHero: React.FC<SummitHeroProps> = ({ year, children }) => (
  <div className="relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #1c0a10 0%, #5a1220 42%, #c8371f 78%, #ff9a3c 100%)' }}>
    <svg
      viewBox="0 0 1200 420" preserveAspectRatio="xMaxYMax slice"
      className="block w-full h-56 sm:h-72 lg:absolute lg:inset-0 lg:h-full"
      role="img" aria-label={`You on the summit, lifting the ${year} flag`}
    >
      {/* Sunrise behind the summit */}
      <circle cx="890" cy="130" r="150" fill="#ff7a2f" opacity="0.35" />
      <circle cx="890" cy="130" r="108" fill="#ffab45" />

      {/* Mountains */}
      <polygon points="0,420 0,350 130,300 240,336 380,262 500,330 640,250 760,318 980,250 1100,300 1200,262 1200,420" fill="#7a1a22" opacity="0.75" />
      <polygon points="380,420 500,400 585,372 640,376 705,322 752,326 800,262 838,254 890,158 942,232 976,240 1024,300 1072,306 1140,366 1200,390 1200,420" fill={DARK} />
      <polygon points="890,158 942,232 922,262 904,230 884,270 866,238 838,254" fill="#ffe3c2" />

      {/* The climb, complete */}
      <polyline points="585,372 640,376 705,322 752,326 800,262 838,254 870,195" fill="none" stroke={GOLD} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />

      {/* Flag, driven up with one arm */}
      <line x1="909" y1="72" x2="922" y2="6" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M921,9 C950,-3 978,22 1018,8 L1010,56 C974,68 944,44 911,55 Z" fill="#fff" />
      <text x="965" y="42" textAnchor="middle" className="font-display" fontSize="30" fill="#c8371f" transform="rotate(3 965 42)">{year}</text>

      {/* You */}
      <g stroke={DARK} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M886,134 L874,156 L873,184" strokeWidth="11" />
        <path d="M892,134 L906,154 L908,180" strokeWidth="11" />
        <path d="M876,102 L902,102 L896,136 L882,136 Z" fill={DARK} strokeWidth="6" />
        <path d="M877,103 L859,84 L853,56" strokeWidth="9" />
        <path d="M901,103 L914,82 L912,56" strokeWidth="9" />
        <circle cx="853" cy="53" r="6.5" fill={DARK} stroke="none" />
        <circle cx="912" cy="55" r="6.5" fill={DARK} stroke="none" />
        <circle cx="888" cy="80" r="11.5" fill={DARK} stroke="none" />
      </g>
    </svg>

    <div className="relative p-6 sm:p-8 lg:min-h-[24rem] lg:w-[56%] flex flex-col justify-center bg-[#1c0a10] lg:bg-transparent">
      <p className="text-[#ffc53d] font-bold text-lg">Vision {year}</p>
      <h2 className="font-display uppercase text-white leading-[0.9] text-7xl sm:text-8xl xl:text-9xl mt-1">I won.</h2>
      <p className="font-display uppercase text-white text-3xl sm:text-4xl mt-3">And I keep winning.</p>
      <div className="mt-6">{children}</div>
    </div>
  </div>
);
