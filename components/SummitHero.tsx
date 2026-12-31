import React from 'react';

// The climb from base camp to the summit, in the drawing's own coordinates
const ROUTE: [number, number][] = [[585, 352], [640, 358], [705, 290], [752, 296], [800, 214], [838, 206], [890, 92]];

const lengths = ROUTE.slice(1).map(([x, y], i) => Math.hypot(x - ROUTE[i][0], y - ROUTE[i][1]));
const total = lengths.reduce((a, b) => a + b, 0);

// Where on the route the climber stands after `percent` of the climb
const climberAt = (percent: number): [number, number] => {
  let left = (Math.min(100, Math.max(0, percent)) / 100) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = left / lengths[i];
      const [[x1, y1], [x2, y2]] = [ROUTE[i], ROUTE[i + 1]];
      return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    }
    left -= lengths[i];
  }
  return ROUTE[ROUTE.length - 1];
};

interface SummitHeroProps {
  year: number;
  progress: number; // average progress of all goals, 0-100
  children: React.ReactNode;
}

export const SummitHero: React.FC<SummitHeroProps> = ({ year, progress, children }) => {
  const [cx, cy] = climberAt(progress);
  const points = ROUTE.map(p => p.join(',')).join(' ');

  return (
    <div className="relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #1c0a10 0%, #5a1220 42%, #c8371f 78%, #ff9a3c 100%)' }}>
      <svg
        viewBox="0 0 1200 420" preserveAspectRatio="xMaxYMax slice"
        className="block w-full h-56 sm:h-72 lg:absolute lg:inset-0 lg:h-full"
        role="img" aria-label={`Mountain climb: ${progress}% of the way to the summit`}
      >
        <polygon points="0,420 0,350 130,300 240,336 380,262 500,330 640,250 760,318 980,230 1100,300 1200,262 1200,420" fill="#7a1a22" opacity="0.75" />
        <polygon points="380,420 500,392 585,350 640,356 705,288 752,294 800,212 838,204 890,90 930,168 968,176 1024,262 1072,270 1140,352 1200,384 1200,420" fill="#150a0e" />
        <polygon points="890,90 930,168 912,206 896,172 876,222 862,190 838,204" fill="#ffe3c2" />
        <polyline points={points} fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="4" strokeDasharray="3 11" strokeLinecap="round" />
        <polyline
          points={points} fill="none" stroke="#ffc53d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
          pathLength={100} strokeDasharray={`${progress} 200`} opacity={progress > 0 ? 1 : 0}
          className="transition-all duration-700 motion-reduce:transition-none"
        />
        <line x1="890" y1="92" x2="890" y2="30" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <polygon points="892,30 950,45 892,62" fill="#ffc53d" />
        <circle cx={cx} cy={cy} r="11" fill="#ffc53d" stroke="#150a0e" strokeWidth="4" />
      </svg>

      <div className="relative p-6 sm:p-8 lg:min-h-[24rem] lg:w-[56%] flex flex-col justify-center bg-[#1c0a10] lg:bg-transparent">
        <p className="text-[#ffc53d] font-bold text-lg">Vision {year}</p>
        <h2 className="font-display uppercase text-white leading-[0.9] text-7xl sm:text-8xl xl:text-9xl mt-1">I won.</h2>
        <p className="font-display uppercase text-white text-3xl sm:text-4xl mt-3">And I keep winning.</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
};
