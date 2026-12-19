import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';

interface GameCoverProps {
  thumbnail: string;
  title: string;
  accent: string;
  className?: string;
}

function SkyHopperPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Sky Hopper poster">
      <rect width="640" height="360" fill="#dcebf5" />
      <circle cx="150" cy="96" r="46" fill="#f8fbfd" />
      <circle cx="192" cy="108" r="34" fill="#f8fbfd" />
      <circle cx="490" cy="80" r="38" fill="#f8fbfd" />
      <circle cx="526" cy="92" r="28" fill="#f8fbfd" />
      <rect x="330" y="0" width="64" height="122" fill="#1e3a5f" />
      <rect x="322" y="112" width="80" height="14" rx="3" fill="#e84c2b" />
      <rect x="330" y="236" width="64" height="106" fill="#1e3a5f" />
      <rect x="322" y="232" width="80" height="14" rx="3" fill="#e84c2b" />
      <rect x="498" y="0" width="60" height="168" fill="#2c4f7c" />
      <rect x="490" y="158" width="76" height="14" rx="3" fill="#e84c2b" />
      <rect x="498" y="274" width="60" height="68" fill="#2c4f7c" />
      <rect x="490" y="270" width="76" height="14" rx="3" fill="#e84c2b" />
      <rect x="0" y="330" width="640" height="30" fill="#84a59d" />
      <path d="M 52 212 Q 160 156 260 184 T 460 218" fill="none" stroke="#0f172a" strokeWidth="3" strokeDasharray="6 10" strokeLinecap="round" opacity="0.45" />
      <g transform="translate(212 174) rotate(-8)">
        <polygon points="56,0 -40,-28 -22,0 -40,28" fill="#ffffff" stroke="#0f172a" strokeWidth="4" strokeLinejoin="round" />
        <line x1="-22" y1="0" x2="56" y2="0" stroke="#0f172a" strokeWidth="3" />
      </g>
    </svg>
  );
}

function TicTacToePoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Tic-Tac-Toe poster">
      <rect width="640" height="360" fill="#f4efe6" />
      <g transform="translate(185 45)">
        <rect width="270" height="270" rx="18" fill="#faf8f4" stroke="#cbd5e1" strokeWidth="3" />
        <line x1="90" y1="22" x2="90" y2="248" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <line x1="180" y1="22" x2="180" y2="248" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <line x1="22" y1="90" x2="248" y2="90" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <line x1="22" y1="180" x2="248" y2="180" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <line x1="42" y1="42" x2="228" y2="228" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" opacity="0.35" />
        <g stroke="#dc2626" strokeWidth="10" strokeLinecap="round">
          <line x1="30" y1="30" x2="66" y2="66" />
          <line x1="66" y1="30" x2="30" y2="66" />
          <line x1="117" y1="117" x2="153" y2="153" />
          <line x1="153" y1="117" x2="117" y2="153" />
          <line x1="204" y1="204" x2="240" y2="240" />
          <line x1="240" y1="204" x2="204" y2="240" />
        </g>
        <g fill="none" stroke="#0f766e" strokeWidth="10">
          <circle cx="222" cy="48" r="20" />
          <circle cx="48" cy="222" r="20" />
        </g>
      </g>
    </svg>
  );
}

function PixelRunnerPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Pixel Runner poster">
      <rect width="640" height="360" fill="#18102b" />
      <circle cx="515" cy="92" r="56" fill="#f43f5e" opacity="0.85" />
      <rect x="0" y="272" width="640" height="88" fill="#120b21" />
      <line x1="0" y1="272" x2="640" y2="272" stroke="#a855f7" strokeWidth="4" />
      {/* Speed lines */}
      <line x1="46" y1="145" x2="112" y2="145" stroke="#c084fc" strokeWidth="4" opacity="0.5" />
      <line x1="72" y1="172" x2="132" y2="172" stroke="#c084fc" strokeWidth="4" opacity="0.35" />
      <line x1="40" y1="202" x2="106" y2="202" stroke="#f43f5e" strokeWidth="4" opacity="0.4" />
      {/* Runner block character */}
      <g transform="translate(170 158)">
        <rect x="0" y="0" width="44" height="58" rx="6" fill="#a855f7" />
        <rect x="12" y="-32" width="38" height="36" rx="6" fill="#c084fc" />
        <rect x="34" y="-22" width="8" height="8" rx="2" fill="#0d0a14" />
        <rect x="6" y="54" width="12" height="24" rx="3" fill="#a855f7" transform="rotate(-18 6 54)" />
        <rect x="28" y="54" width="12" height="24" rx="3" fill="#c084fc" transform="rotate(24 28 54)" />
      </g>
      {/* Obstacles */}
      <rect x="396" y="208" width="28" height="64" rx="4" fill="#f43f5e" />
      <rect x="382" y="226" width="14" height="22" rx="3" fill="#fb7185" />
      <rect x="424" y="218" width="14" height="24" rx="3" fill="#fb7185" />
      <rect x="518" y="228" width="26" height="44" rx="4" fill="#e11d48" />
    </svg>
  );
}

function ConnectFourPoster() {
  const cols = 7;
  const rows = 5;
  const boardX = 128;
  const boardY = 48;
  const cell = 54;
  const discs = [
    [1, 4, '#a855f7'],
    [2, 4, '#f43f5e'],
    [2, 3, '#f43f5e'],
    [3, 4, '#a855f7'],
    [3, 3, '#f43f5e'],
    [3, 2, '#a855f7'],
    [4, 4, '#f43f5e'],
    [4, 3, '#a855f7'],
    [4, 2, '#f43f5e'],
    [5, 4, '#a855f7'],
    [5, 3, '#f43f5e'],
    [2, 2, '#a855f7'],
  ] as const;

  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Connect Four poster">
      <rect width="640" height="360" fill="#170f28" />
      <rect x={boardX - 18} y={boardY - 12} width={cols * cell + 36} height={rows * cell + 28} rx="22" fill="#2c1d4a" stroke="#6d28d9" strokeWidth="4" />
      {Array.from({ length: cols }).map((_, c) =>
        Array.from({ length: rows }).map((__, r) => {
          const match = discs.find(([dc, dr]) => dc === c && dr === r);
          return (
            <circle
              key={`${c}-${r}`}
              cx={boardX + c * cell + cell / 2}
              cy={boardY + r * cell + cell / 2}
              r={19}
              fill={match ? match[2] : '#0f0a1c'}
            />
          );
        }),
      )}
      <line
        x1={boardX + 1 * cell + cell / 2}
        y1={boardY + 4 * cell + cell / 2}
        x2={boardX + 4 * cell + cell / 2}
        y2={boardY + 1 * cell + cell / 2}
        stroke="#fde047"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.35"
      />
    </svg>
  );
}

function MemoryMatchPoster() {
  const cards = [
    { x: 140, y: 58, open: false },
    { x: 236, y: 58, open: true, color: '#a855f7', shape: 'circle' },
    { x: 332, y: 58, open: false },
    { x: 428, y: 58, open: true, color: '#f43f5e', shape: 'diamond' },
    { x: 140, y: 194, open: true, color: '#f43f5e', shape: 'diamond' },
    { x: 236, y: 194, open: false },
    { x: 332, y: 194, open: true, color: '#a855f7', shape: 'circle' },
    { x: 428, y: 194, open: false },
  ];
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Memory Match poster">
      <rect width="640" height="360" fill="#160f26" />
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y})`}>
          <rect
            width="78"
            height="112"
            rx="12"
            fill={c.open ? '#2a1b47' : '#1f1533'}
            stroke={c.open ? c.color : '#4c3575'}
            strokeWidth="4"
          />
          {c.open ? (
            c.shape === 'circle' ? (
              <circle cx="39" cy="56" r="20" fill={c.color} />
            ) : (
              <polygon points="39,30 61,56 39,82 17,56" fill={c.color} />
            )
          ) : (
            <circle cx="39" cy="56" r="10" fill="#4c3575" opacity="0.65" />
          )}
        </g>
      ))}
    </svg>
  );
}

function SpaceBlasterPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Space Blaster poster">
      <rect width="640" height="360" fill="#110a20" />
      {/* Stars */}
      {[[70, 50], [160, 120], [540, 74], [480, 190], [110, 270], [575, 290], [290, 42], [410, 118]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 === 0 ? 3 : 2} fill="#e9d5ff" opacity="0.7" />
      ))}
      {/* Enemy ships */}
      {[176, 268, 360, 452].map((x, i) => (
        <g key={i} transform={`translate(${x} ${i % 2 === 0 ? 78 : 114})`}>
          <rect x="-22" y="-12" width="44" height="24" rx="6" fill="#f43f5e" />
          <rect x="-12" y="10" width="24" height="8" rx="3" fill="#fb7185" />
        </g>
      ))}
      {/* Laser */}
      <rect x="316" y="150" width="8" height="82" rx="4" fill="#c084fc" />
      {/* Player starship */}
      <g transform="translate(320 278)">
        <polygon points="0,-38 38,24 12,14 0,28 -12,14 -38,24" fill="#a855f7" stroke="#f5f3ff" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="0,-16 8,8 -8,8" fill="#fde047" />
      </g>
    </svg>
  );
}

function PulseMemoryPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Pulse Memory poster">
      <rect width="640" height="360" fill="#160f26" />
      <g transform="translate(190 50)">
        <rect x="0" y="0" width="120" height="120" rx="22" fill="#a855f7" />
        <rect x="140" y="0" width="120" height="120" rx="22" fill="#f43f5e" />
        <rect x="0" y="140" width="120" height="120" rx="22" fill="#38bdf8" />
        <rect x="140" y="140" width="120" height="120" rx="22" fill="#10b981" />
        <circle cx="130" cy="130" r="34" fill="#160f26" stroke="#f5f3ff" strokeWidth="4" />
        <circle cx="130" cy="130" r="10" fill="#f43f5e" />
      </g>
    </svg>
  );
}

function GridBonkPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Grid Bonk poster">
      <rect width="640" height="360" fill="#180f27" />
      {[0, 1, 2].map((col) =>
        [0, 1, 2].map((row) => {
          const cx = 200 + col * 120;
          const cy = 78 + row * 100;
          const lit = (col === 1 && row === 1) || (col === 2 && row === 0);
          return (
            <g key={`${col}-${row}`}>
              <ellipse cx={cx} cy={cy + 20} rx="42" ry="18" fill="#0c0817" stroke="#4c3575" strokeWidth="3" />
              {lit && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="24"
                  fill={col === 1 ? '#f43f5e' : '#a855f7'}
                  stroke="#fff1f2"
                  strokeWidth="3"
                />
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}

function ReactionRushPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Reaction Rush poster">
      <rect width="640" height="360" fill="#101f24" />
      <circle cx="320" cy="180" r="118" fill="none" stroke="#10b981" strokeWidth="8" opacity="0.28" />
      <circle cx="320" cy="180" r="82" fill="none" stroke="#10b981" strokeWidth="8" opacity="0.55" />
      <circle cx="320" cy="180" r="46" fill="#10b981" />
      <polygon points="326,144 300,184 322,184 314,218 342,174 320,174" fill="#06281e" />
    </svg>
  );
}

function WordScramblePoster() {
  const letters = [
    { ch: 'P', x: 112, y: 120, rot: -6, fill: '#a855f7' },
    { ch: 'I', x: 202, y: 112, rot: 4, fill: '#2a1b47' },
    { ch: 'X', x: 288, y: 126, rot: -5, fill: '#f43f5e' },
    { ch: 'E', x: 376, y: 114, rot: 6, fill: '#2a1b47' },
    { ch: 'L', x: 462, y: 122, rot: -4, fill: '#f59e0b' },
  ];
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Word Scramble poster">
      <rect width="640" height="360" fill="#19102a" />
      {letters.map((l) => (
        <g key={l.ch} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}>
          <rect width="74" height="84" rx="14" fill={l.fill} stroke="#f5f3ff" strokeWidth="3" strokeOpacity="0.3" />
          <text
            x="37"
            y="56"
            textAnchor="middle"
            fontSize="44"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
            fill="#ffffff"
          >
            {l.ch}
          </text>
        </g>
      ))}
      <rect x="190" y="256" width="260" height="12" rx="6" fill="#4c3575" />
      <rect x="190" y="256" width="160" height="12" rx="6" fill="#f43f5e" />
    </svg>
  );
}

function BuildDuelPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Build Duel 1v1 poster">
      <rect width="640" height="360" fill="#130b24" />
      <g stroke="#a855f7" strokeOpacity="0.16" strokeWidth="1.5">
        {[80, 160, 240, 320, 400, 480, 560].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="360" />
        ))}
        {[60, 120, 180, 240, 300].map((y) => (
          <line key={y} x1="0" y1={y} x2="640" y2={y} />
        ))}
      </g>
      {/* Cover build blocks */}
      <rect x="260" y="96" width="44" height="44" rx="6" fill="#4c1d95" stroke="#a855f7" strokeWidth="3" />
      <rect x="260" y="146" width="44" height="44" rx="6" fill="#4c1d95" stroke="#a855f7" strokeWidth="3" />
      <rect x="336" y="176" width="44" height="44" rx="6" fill="#881337" stroke="#f43f5e" strokeWidth="3" />
      <rect x="336" y="226" width="44" height="44" rx="6" fill="#881337" stroke="#f43f5e" strokeWidth="3" />
      {/* Blaster bolt */}
      <line x1="176" y1="226" x2="452" y2="128" stroke="#e879f9" strokeWidth="5" strokeDasharray="16 14" strokeLinecap="round" />
      {/* Player fighter */}
      <g transform="translate(148 236) rotate(-18)">
        <rect x="12" y="-7" width="32" height="14" rx="4" fill="#e9d5ff" />
        <circle cx="0" cy="0" r="24" fill="#a855f7" stroke="#f5f3ff" strokeWidth="4" />
      </g>
      {/* Opponent fighter */}
      <g transform="translate(492 120) rotate(162)">
        <rect x="12" y="-7" width="32" height="14" rx="4" fill="#fecdd3" />
        <circle cx="0" cy="0" r="24" fill="#f43f5e" stroke="#f5f3ff" strokeWidth="4" />
      </g>
      <text x="320" y="54" textAnchor="middle" fontSize="28" fontWeight="900" fontFamily="system-ui, sans-serif" fill="#ffffff" letterSpacing="2">
        1V1
      </text>
    </svg>
  );
}

function SniperRangePoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Neon Aim Lab poster">
      <rect width="640" height="360" fill="#160d26" />
      <circle cx="320" cy="180" r="108" fill="#f43f5e" />
      <circle cx="320" cy="180" r="76" fill="#160d26" />
      <circle cx="320" cy="180" r="46" fill="#a855f7" />
      <circle cx="320" cy="180" r="16" fill="#fde047" />
      <g stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.9">
        <line x1="320" y1="36" x2="320" y2="122" />
        <line x1="320" y1="238" x2="320" y2="324" />
        <line x1="176" y1="180" x2="262" y2="180" />
        <line x1="378" y1="180" x2="464" y2="180" />
      </g>
    </svg>
  );
}

function DriftRushPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Cyber Drift poster">
      <rect width="640" height="360" fill="#140c24" />
      <polygon points="180,360 280,0 360,0 460,360" fill="#1f1438" />
      <line x1="250" y1="360" x2="306" y2="0" stroke="#a855f7" strokeWidth="4" strokeDasharray="24 22" opacity="0.65" />
      <line x1="390" y1="360" x2="334" y2="0" stroke="#a855f7" strokeWidth="4" strokeDasharray="24 22" opacity="0.65" />
      {/* Enemy car */}
      <rect x="276" y="76" width="44" height="68" rx="8" fill="#f43f5e" />
      <rect x="284" y="108" width="28" height="20" rx="4" fill="#0d0a14" />
      {/* Player car */}
      <rect x="318" y="218" width="52" height="82" rx="10" fill="#a855f7" stroke="#f5f3ff" strokeWidth="3" />
      <rect x="326" y="226" width="12" height="8" rx="2" fill="#fde047" />
      <rect x="350" y="226" width="12" height="8" rx="2" fill="#fde047" />
      <rect x="328" y="246" width="32" height="24" rx="4" fill="#0d0a14" />
      {/* Boost orb */}
      <circle cx="238" cy="212" r="18" fill="#c084fc" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}

function AirHockeyPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Neon Striker poster">
      <rect width="640" height="360" fill="#150d26" />
      <rect x="70" y="38" width="500" height="284" rx="24" fill="#1d1236" stroke="#a855f7" strokeWidth="4" />
      <line x1="320" y1="38" x2="320" y2="322" stroke="#a855f7" strokeOpacity="0.45" strokeWidth="4" />
      <circle cx="320" cy="180" r="54" fill="none" stroke="#a855f7" strokeOpacity="0.45" strokeWidth="4" />
      <rect x="64" y="114" width="12" height="132" rx="4" fill="#a855f7" />
      <rect x="564" y="114" width="12" height="132" rx="4" fill="#f43f5e" />
      <circle cx="176" cy="196" r="34" fill="#a855f7" stroke="#f5f3ff" strokeWidth="4" />
      <circle cx="468" cy="158" r="34" fill="#f43f5e" stroke="#f5f3ff" strokeWidth="4" />
      <circle cx="332" cy="180" r="18" fill="#f5f3ff" />
    </svg>
  );
}

function TowerDefensePoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Core Guard poster">
      <rect width="640" height="360" fill="#140c24" />
      {/* Track path */}
      <polyline points="20,210 180,210 180,104 390,104 390,256 600,256" fill="none" stroke="#2f1f54" strokeWidth="54" strokeLinecap="round" strokeLinejoin="round" />
      {/* Turrets */}
      <rect x="234" y="156" width="44" height="44" rx="8" fill="#a855f7" stroke="#fff" strokeWidth="3" />
      <rect x="444" y="148" width="44" height="44" rx="8" fill="#f43f5e" stroke="#fff" strokeWidth="3" />
      {/* Laser beam */}
      <line x1="256" y1="178" x2="296" y2="104" stroke="#e879f9" strokeWidth="5" />
      {/* Enemies */}
      <circle cx="296" cy="104" r="16" fill="#fb7185" />
      <circle cx="240" cy="104" r="14" fill="#f43f5e" />
      <circle cx="180" cy="160" r="14" fill="#f43f5e" />
      {/* Core */}
      <circle cx="576" cy="256" r="28" fill="#f43f5e" stroke="#fff" strokeWidth="4" />
    </svg>
  );
}

function DodgeArenaPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full block" role="img" aria-label="Dodge Arena poster">
      <rect width="640" height="360" fill="#0f1526" />
      {/* Dash trail */}
      <circle cx="220" cy="212" r="20" fill="#06b6d4" opacity="0.22" />
      <circle cx="268" cy="198" r="22" fill="#06b6d4" opacity="0.45" />
      <circle cx="320" cy="180" r="26" fill="#06b6d4" stroke="#f5f3ff" strokeWidth="4" />
      {/* Incoming orbs */}
      {[
        [110, 92, 22],
        [520, 86, 20],
        [496, 274, 24],
        [146, 290, 18],
        [366, 62, 16],
        [424, 228, 16],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#f43f5e" />
      ))}
    </svg>
  );
}

function CyberGlidePoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="cgBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#090414" />
          <stop offset="65%" stopColor="#1b0933" />
          <stop offset="100%" stopColor="#2e0825" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#cgBg)" />
      <circle cx="430" cy="255" r="105" fill="#f43f5e" opacity="0.22" />
      {[80, 160, 240, 320, 400, 480, 560].map((x) => (
        <line key={x} x1={x} y1="0" x2={x} y2="328" stroke="#a855f7" strokeOpacity="0.14" strokeWidth="1.5" />
      ))}
      {/* Laser gates */}
      <rect x="330" y="0" width="56" height="106" fill="#3b0764" stroke="#e879f9" strokeWidth="3" />
      <rect x="322" y="96" width="72" height="16" rx="3" fill="#e879f9" />
      <rect x="330" y="232" width="56" height="98" fill="#3b0764" stroke="#e879f9" strokeWidth="3" />
      <rect x="322" y="224" width="72" height="16" rx="3" fill="#e879f9" />
      <rect x="515" y="0" width="56" height="154" fill="#4c0519" stroke="#fb7185" strokeWidth="3" />
      <rect x="507" y="144" width="72" height="16" rx="3" fill="#fb7185" />
      <rect x="515" y="276" width="56" height="54" fill="#4c0519" stroke="#fb7185" strokeWidth="3" />
      <rect x="507" y="268" width="72" height="16" rx="3" fill="#fb7185" />
      {/* Trail + Glider */}
      <path d="M55 215 Q125 180 186 168" fill="none" stroke="#c084fc" strokeWidth="12" strokeLinecap="round" opacity="0.55" />
      <path d="M90 202 Q145 178 190 168" fill="none" stroke="#f5d0fe" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(205, 166) rotate(-14)">
        <polygon points="-28,0 -6,-20 4,0 -8,18" fill="#9333ea" />
        <polygon points="34,0 -14,-18 -24,0 -14,18" fill="#f43f5e" stroke="#fff1f2" strokeWidth="3" />
        <ellipse cx="7" cy="-3" rx="9" ry="5" fill="#f5d0fe" />
      </g>
      {/* Ground */}
      <rect x="0" y="328" width="640" height="32" fill="#120624" />
      <line x1="0" y1="328" x2="640" y2="328" stroke="#f43f5e" strokeWidth="3" />
    </svg>
  );
}

function SpikeDashPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="sdBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#090418" />
          <stop offset="70%" stopColor="#1f0a3a" />
          <stop offset="100%" stopColor="#310828" />
        </linearGradient>
        <linearGradient id="sdCube" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#f43f5e" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#sdBg)" />
      {[110, 290, 470].map((x) => (
        <rect key={x} x={x} y="92" width="56" height="56" fill="none" stroke="#c084fc" strokeOpacity="0.16" strokeWidth="2.5" transform={`rotate(45 ${x + 28} 120)`} />
      ))}
      {/* Ground */}
      <rect x="0" y="272" width="640" height="88" fill="#120624" />
      <line x1="0" y1="272" x2="640" y2="272" stroke="#c084fc" strokeWidth="4" />
      {[40, 120, 200, 280, 360, 440, 520, 600].map((x) => (
        <line key={x} x1={x} y1="272" x2={x} y2="360" stroke="#f43f5e" strokeOpacity="0.28" strokeWidth="2" />
      ))}
      {/* Spikes */}
      {[290, 336, 480].map((x) => (
        <polygon key={x} points={`${x},272 ${x + 23},222 ${x + 46},272`} fill="#be123c" stroke="#fda4af" strokeWidth="3" />
      ))}
      {/* Platform block */}
      <rect x="404" y="216" width="66" height="56" fill="#2e1065" stroke="#e879f9" strokeWidth="3.5" />
      <rect x="415" y="226" width="44" height="10" fill="#f43f5e" opacity="0.5" />
      {/* Trail + Rotating Cube */}
      <path d="M55 245 Q150 185 206 142" fill="none" stroke="#f43f5e" strokeWidth="14" strokeLinecap="round" opacity="0.55" />
      <g transform="translate(222, 136) rotate(26)">
        <rect x="-32" y="-32" width="64" height="64" fill="url(#sdCube)" stroke="#ffffff" strokeWidth="4" />
        <rect x="-13" y="-13" width="26" height="26" fill="#120624" />
        <rect x="-6" y="-6" width="12" height="12" fill="#f5d0fe" />
      </g>
    </svg>
  );
}

function NeonSlashPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <rect width="640" height="360" fill="#0d051a" />
      <circle cx="320" cy="175" r="190" fill="#4c1d95" opacity="0.22" />
      {[80, 160, 240, 320, 400, 480, 560].map((x) => (
        <line key={x} x1={x} y1="0" x2={x} y2="360" stroke="#a855f7" strokeOpacity="0.1" />
      ))}
      {/* Sliced glowing orb */}
      <g transform="translate(250, 165) rotate(-25)">
        <path d="M -52 0 A 52 52 0 0 1 52 0 Z" fill="#c084fc" stroke="#f5d0fe" strokeWidth="3" transform="translate(-8,-10)" />
        <path d="M -52 0 A 52 52 0 0 0 52 0 Z" fill="#a855f7" stroke="#f5d0fe" strokeWidth="3" transform="translate(8,10)" />
      </g>
      {/* Second orb */}
      <circle cx="445" cy="128" r="38" fill="#fb7185" stroke="#fff1f2" strokeWidth="3" />
      <circle cx="432" cy="115" r="10" fill="#ffffff" opacity="0.65" />
      {/* Spiked Bomb */}
      <g transform="translate(458, 254)">
        <circle r="30" fill="#181020" stroke="#ef4444" strokeWidth="4" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 32} cy={Math.sin((a * Math.PI) / 180) * 32} r="6" fill="#ef4444" />
        ))}
        <text y="7" textAnchor="middle" fill="#fde047" fontSize="24" fontWeight="900">!</text>
      </g>
      {/* Blade slash */}
      <path d="M 88 268 Q 255 150 515 72" fill="none" stroke="#f43f5e" strokeWidth="14" strokeLinecap="round" opacity="0.85" />
      <path d="M 88 268 Q 255 150 515 72" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
      {/* Spark dots */}
      {[[198,195],[298,132],[326,188],[216,138]].map(([x,y], i) => (
        <circle key={i} cx={x} cy={y} r="6" fill="#facc15" />
      ))}
    </svg>
  );
}

function NeonCrossPoster() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <rect width="640" height="360" fill="#080412" />
      {/* Safe lane */}
      <rect x="64" y="0" width="512" height="72" fill="#1a0d33" />
      {/* River lane */}
      <rect x="64" y="72" width="512" height="72" fill="#0d1b36" />
      <rect x="120" y="84" width="136" height="48" rx="10" fill="#581c87" stroke="#e879f9" strokeWidth="3" />
      <rect x="355" y="84" width="150" height="48" rx="10" fill="#581c87" stroke="#e879f9" strokeWidth="3" />
      {/* Safe center */}
      <rect x="64" y="144" width="512" height="72" fill="#210f40" />
      {/* Highway lane */}
      <rect x="64" y="216" width="512" height="72" fill="#0d0a1a" />
      <line x1="64" y1="252" x2="576" y2="252" stroke="#f43f5e" strokeOpacity="0.4" strokeDasharray="18 16" strokeWidth="3" />
      <rect x="108" y="226" width="102" height="52" rx="10" fill="#f43f5e" />
      <rect x="130" y="234" width="52" height="36" rx="4" fill="#1e1033" />
      <rect x="392" y="226" width="112" height="52" rx="10" fill="#c084fc" />
      <rect x="416" y="234" width="58" height="36" rx="4" fill="#1e1033" />
      {/* Bottom safe */}
      <rect x="64" y="288" width="512" height="72" fill="#180c30" />
      {/* Borders */}
      <line x1="64" y1="0" x2="64" y2="360" stroke="#c084fc" strokeWidth="4" />
      <line x1="576" y1="0" x2="576" y2="360" stroke="#c084fc" strokeWidth="4" />
      {/* Player cube */}
      <g transform="translate(320, 180)">
        <rect x="-24" y="-24" width="48" height="48" rx="12" fill="#e879f9" stroke="#fff" strokeWidth="3.5" />
        <rect x="-11" y="-12" width="7" height="9" rx="2" fill="#0a0414" />
        <rect x="4" y="-12" width="7" height="9" rx="2" fill="#0a0414" />
      </g>
    </svg>
  );
}

function OrbShooterPoster() {
  const rows = [
    ['#c084fc', '#c084fc', '#f43f5e', '#f43f5e', '#38bdf8', '#38bdf8', '#facc15', '#34d399', '#c084fc'],
    ['#f43f5e', '#c084fc', '#f43f5e', '#38bdf8', '#38bdf8', '#facc15', '#facc15', '#34d399'],
    ['#38bdf8', '#34d399', '#34d399', '#c084fc', '#c084fc', '#f43f5e', '#facc15', '#38bdf8', '#f43f5e'],
  ];
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <rect width="640" height="360" fill="#090414" />
      <rect x="92" y="18" width="456" height="324" rx="14" fill="#160a2a" stroke="#a855f7" strokeOpacity="0.45" strokeWidth="3" />
      {rows.map((row, ri) =>
        row.map((color, ci) => {
          const x = 132 + ci * 47 + (ri % 2 === 1 ? 23 : 0);
          const y = 52 + ri * 40;
          return (
            <g key={`${ri}-${ci}`}>
              <circle cx={x} cy={y} r="20" fill={color} />
              <circle cx={x - 6} cy={y - 6} r="5.5" fill="#fff" opacity="0.6" />
            </g>
          );
        })
      )}
      <line x1="96" y1="264" x2="544" y2="264" stroke="#f43f5e" strokeOpacity="0.45" strokeDasharray="10 10" strokeWidth="2.5" />
      {/* Aim dots */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={320 - i * 16} cy={274 - i * 24} r="4.5" fill="#fff" opacity={0.65 - i * 0.08} />
      ))}
      {/* Shooter orb */}
      <circle cx="320" cy="300" r="24" fill="#c084fc" stroke="#fff" strokeWidth="3" />
      <circle cx="312" cy="292" r="6" fill="#fff" opacity="0.7" />
      <circle cx="394" cy="304" r="15" fill="#f43f5e" />
    </svg>
  );
}

function WordBlitzPoster() {
  const rows = [
    [
      { l: 'P', c: '#271a3d', b: '#4c3575' },
      { l: 'I', c: '#b45309', b: '#fbbf24' },
      { l: 'X', c: '#271a3d', b: '#4c3575' },
      { l: 'E', c: '#16a34a', b: '#4ade80' },
      { l: 'L', c: '#271a3d', b: '#4c3575' },
    ],
    [
      { l: 'B', c: '#16a34a', b: '#4ade80' },
      { l: 'L', c: '#16a34a', b: '#4ade80' },
      { l: 'I', c: '#16a34a', b: '#4ade80' },
      { l: 'T', c: '#16a34a', b: '#4ade80' },
      { l: 'Z', c: '#16a34a', b: '#4ade80' },
    ],
    [
      { l: '', c: '#160b29', b: '#a855f7' },
      { l: '', c: '#160b29', b: '#a855f7' },
      { l: '', c: '#160b29', b: '#f43f5e' },
      { l: '', c: '#160b29', b: '#6b21a8' },
      { l: '', c: '#160b29', b: '#6b21a8' },
    ],
  ];
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="wbBg" cx="50%" cy="20%" r="80%">
          <stop offset="0%" stopColor="#2c1054" />
          <stop offset="100%" stopColor="#0a0414" />
        </radialGradient>
      </defs>
      <rect width="640" height="360" fill="url(#wbBg)" />
      {rows.map((row, ri) =>
        row.map((tile, ci) => {
          const x = 148 + ci * 70;
          const y = 66 + ri * 78;
          return (
            <g key={`${ri}-${ci}`}>
              <rect x={x} y={y} width="60" height="64" rx="11" fill={tile.c} stroke={tile.b} strokeWidth="3.5" />
              {tile.l ? (
                <text x={x + 30} y={y + 42} textAnchor="middle" fill="#ffffff" fontSize="30" fontWeight="900" fontFamily="system-ui, sans-serif">
                  {tile.l}
                </text>
              ) : null}
            </g>
          );
        })
      )}
    </svg>
  );
}

function CustomPoster({ title, accent }: { title: string; accent: string }) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center bg-[#18102b]"
      style={{
        backgroundImage: `radial-gradient(circle at 30% 25%, ${accent}38 0%, transparent 55%), radial-gradient(circle at 75% 80%, #f43f5e24 0%, transparent 50%)`,
      }}
    >
      <div
        className="flex h-14 w-14 items-center justify-center rounded-xl text-white"
        style={{ backgroundColor: accent }}
      >
        <Gamepad2 className="h-7 w-7" aria-hidden="true" />
      </div>
      <span className="font-display text-lg font-bold tracking-tight text-white line-clamp-2">
        {title}
      </span>
    </div>
  );
}

export function GameCover({ thumbnail, title, accent, className = '' }: GameCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const posterMap: Record<string, React.ReactNode> = {
    'svg:sky-hopper': <SkyHopperPoster />,
    'svg:tic-tac-toe': <TicTacToePoster />,
    'svg:pixel-runner': <PixelRunnerPoster />,
    'svg:connect-four': <ConnectFourPoster />,
    'svg:memory-match': <MemoryMatchPoster />,
    'svg:space-blaster': <SpaceBlasterPoster />,
    'svg:pulse-memory': <PulseMemoryPoster />,
    'svg:grid-bonk': <GridBonkPoster />,
    'svg:reaction-rush': <ReactionRushPoster />,
    'svg:word-scramble': <WordScramblePoster />,
    'svg:build-duel': <BuildDuelPoster />,
    'svg:sniper-range': <SniperRangePoster />,
    'svg:drift-rush': <DriftRushPoster />,
    'svg:air-hockey': <AirHockeyPoster />,
    'svg:tower-defense': <TowerDefensePoster />,
    'svg:dodge-arena': <DodgeArenaPoster />,
    'svg:cyber-glide': <CyberGlidePoster />,
    'svg:spike-dash': <SpikeDashPoster />,
    'svg:neon-slash': <NeonSlashPoster />,
    'svg:neon-cross': <NeonCrossPoster />,
    'svg:orb-shooter': <OrbShooterPoster />,
    'svg:word-blitz': <WordBlitzPoster />,
  };

  if (thumbnail in posterMap) {
    return <div className={`overflow-hidden bg-[#160f26] ${className}`}>{posterMap[thumbnail]}</div>;
  }

  if (thumbnail.startsWith('svg:') || imgFailed || !thumbnail) {
    return (
      <div className={`overflow-hidden ${className}`}>
        <CustomPoster title={title} accent={accent} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#160f26] ${className}`}>
      <img
        src={thumbnail}
        alt={`${title} game cover`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
