import React from 'react';
import { Car, Crown, Hexagon, Shield, Ship, Star } from 'lucide-react';
import { AppearanceSkinId, BoardMapId, BoardSpace, PlayerState } from '../game/types';

/**
 * Cute round colored character token OR any of the 11 custom character skins
 * (Santa Claus, Navy, Red Wine, Cloud, Lilac, Bomb, Apple, Poop, Strawberry, Fire, Lemon)
 * matching image_cf249930.png!
 */
export const EyeToken: React.FC<{
  color: string;
  skin?: AppearanceSkinId;
  size?: number;
  className?: string;
  showEyes?: boolean;
  glow?: boolean;
}> = ({ color, skin, size = 28, className = '', showEyes = true, glow = false }) => {
  const glowStyle = glow
    ? { filter: `drop-shadow(0 0 18px ${color}b8) drop-shadow(0 4px 10px rgba(0,0,0,0.45))` }
    : undefined;

  const isWhiteClassic =
    (!skin || skin === 'classic') &&
    (color.toLowerCase() === '#ffffff' || color.toLowerCase() === '#f8fafc');

  const renderEyes = (y = 39, r = 7.8, lx = 22.5, rx = 41.5, outline = false) =>
    showEyes ? (
      <>
        <circle
          cx={lx}
          cy={y}
          r={r}
          fill="#ffffff"
          stroke={outline ? '#161124' : undefined}
          strokeWidth={outline ? 1.8 : undefined}
        />
        <circle cx={lx + r * 0.22} cy={y + r * 0.16} r={r * 0.48} fill="#161124" />
        <circle
          cx={rx}
          cy={y}
          r={r}
          fill="#ffffff"
          stroke={outline ? '#161124' : undefined}
          strokeWidth={outline ? 1.8 : undefined}
        />
        <circle cx={rx + r * 0.22} cy={y + r * 0.16} r={r * 0.48} fill="#161124" />
      </>
    ) : null;

  if (skin === 'santa') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        {/* Hat */}
        <path d="M18 24 C20 10, 38 6, 48 16 L46 26 Z" fill="#e5484d" />
        <circle cx="51" cy="18" r="5" fill="#ffffff" />
        <rect x="14" y="22" width="35" height="7" rx="3.5" fill="#f8fafc" />
        {/* Face */}
        <circle cx="32" cy="39" r="20" fill="#f1c7a6" />
        {/* Beard */}
        <path d="M12 38 C12 56, 52 56, 52 38 C49 45, 42 46, 32 45 C22 46, 15 45, 12 38 Z" fill="#ffffff" />
        {/* Mustache */}
        <path d="M21 44 C26 40, 30 43, 32 46 C34 43, 38 40, 43 44 C39 49, 34 49, 32 47 C30 49, 25 49, 21 44 Z" fill="#f1f5f9" />
        {renderEyes(35.5, 6.2, 23.5, 40.5)}
      </svg>
    );
  }

  if (skin === 'cloud') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <linearGradient id="cloud-g" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="72%" stopColor="#dce3ec" />
            <stop offset="100%" stopColor="#a6b2c2" />
          </linearGradient>
        </defs>
        <path d="M16 49 h33 c8 0 12-5 12-11 c0-6-5-10-10-10 c-1-9-9-15-18-15 c-8 0-15 5-17 12 c-7 0-13 5-13 12 c0 7 5 12 13 12 z" fill="url(#cloud-g)" />
        {renderEyes(38, 7.6, 23.5, 41.5)}
      </svg>
    );
  }

  if (skin === 'lilac') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <linearGradient id="lilac-g" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d1b5ff" />
            <stop offset="100%" stopColor="#9462f5" />
          </linearGradient>
        </defs>
        <circle cx="22" cy="23" r="15" fill="url(#lilac-g)" />
        <circle cx="42" cy="23" r="15" fill="url(#lilac-g)" />
        <circle cx="22" cy="40" r="15" fill="url(#lilac-g)" />
        <circle cx="42" cy="40" r="15" fill="url(#lilac-g)" />
        {renderEyes(38, 7.8, 22.5, 41.5)}
      </svg>
    );
  }

  if (skin === 'bomb') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <radialGradient id="bomb-g" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#6f6770" />
            <stop offset="55%" stopColor="#433c44" />
            <stop offset="100%" stopColor="#1e1a21" />
          </radialGradient>
        </defs>
        {/* Cap & Fuse */}
        <rect x="35" y="13" width="12" height="8" rx="2" transform="rotate(30 41 17)" fill="#5c535f" />
        <path d="M44 14 Q50 8 53 12" stroke="#d4a373" strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* Spark */}
        <path d="M53 5 L55 10 L60 11 L55 13 L53 18 L51 13 L46 11 L51 10 Z" fill="#facc15" />
        {/* Body */}
        <circle cx="29" cy="36" r="22" fill="url(#bomb-g)" />
        {renderEyes(39.5, 7, 20.5, 37.5)}
      </svg>
    );
  }

  if (skin === 'apple') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <linearGradient id="apple-g" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#99f080" />
            <stop offset="55%" stopColor="#52c949" />
            <stop offset="100%" stopColor="#2e9436" />
          </linearGradient>
        </defs>
        <path d="M32 16 Q32 8 38 7" stroke="#5d4037" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M32 13 C38 6, 48 9, 44 17 C39 18, 34 16, 32 13 Z" fill="#4ade80" />
        <path d="M32 18 C22 10, 9 18, 10 34 C11 49, 21 57, 32 54 C43 57, 53 49, 54 34 C55 18, 42 10, 32 18 Z" fill="url(#apple-g)" />
        {renderEyes(38, 7.6, 22.5, 41.5)}
      </svg>
    );
  }

  if (skin === 'poop') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <linearGradient id="poop-g" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#b5743f" />
            <stop offset="55%" stopColor="#854f27" />
            <stop offset="100%" stopColor="#593215" />
          </linearGradient>
        </defs>
        <path d="M32 7 C38 14, 34 19, 39 22 C46 23, 49 29, 46 34 C53 36, 56 44, 52 50 C48 56, 16 56, 12 50 C8 44, 11 36, 18 34 C15 29, 18 23, 25 22 C28 17, 29 12, 32 7 Z" fill="url(#poop-g)" />
        {renderEyes(41, 7.4, 23, 41)}
      </svg>
    );
  }

  if (skin === 'strawberry') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <linearGradient id="straw-g" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff7378" />
            <stop offset="58%" stopColor="#de3e47" />
            <stop offset="100%" stopColor="#a6242b" />
          </linearGradient>
        </defs>
        {/* Body */}
        <path d="M12 24 C10 38, 22 57, 32 57 C42 57, 54 38, 52 24 C50 15, 14 15, 12 24 Z" fill="url(#straw-g)" />
        {/* Seeds */}
        {[[20, 26], [30, 24], [41, 26], [26, 31], [37, 31], [17, 35], [46, 35], [32, 50]].map(([cx, cy], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx="1.4" ry="2.2" fill="#ffe1b0" opacity="0.8" />
        ))}
        {/* Crown leaves */}
        <path d="M32 6 L35 16 L47 13 L39 20 L48 24 L32 21 L16 24 L25 20 L17 13 L29 16 Z" fill="#46b944" />
        {renderEyes(39, 7.4, 23, 41)}
      </svg>
    );
  }

  if (skin === 'fire') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <linearGradient id="fire-g" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffd52e" />
            <stop offset="45%" stopColor="#ff7721" />
            <stop offset="100%" stopColor="#e53528" />
          </linearGradient>
        </defs>
        <path d="M32 5 C35 16, 42 18, 43 12 C51 21, 56 32, 52 44 C48 54, 40 57, 32 57 C22 57, 13 50, 12 39 C11 29, 17 22, 23 17 C24 23, 28 19, 32 5 Z" fill="url(#fire-g)" />
        {renderEyes(40, 7.4, 23, 41)}
      </svg>
    );
  }

  if (skin === 'lemon') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 select-none ${className}`} style={glowStyle} aria-hidden="true">
        <defs>
          <linearGradient id="lemon-g" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff766" />
            <stop offset="55%" stopColor="#ffe119" />
            <stop offset="100%" stopColor="#e5b800" />
          </linearGradient>
        </defs>
        <path d="M12 46 C7 42, 10 30, 19 21 C28 12, 41 9, 48 12 C54 10, 56 14, 53 19 C57 26, 52 38, 43 47 C34 55, 22 57, 15 53 C10 54, 9 50, 12 46 Z" fill="url(#lemon-g)" />
        {renderEyes(39, 7.2, 22.5, 40.5)}
      </svg>
    );
  }

  const effectiveColor = skin === 'navy' ? '#2744a8' : skin === 'red-wine' ? '#5c1f1f' : color;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 select-none ${className}`}
      style={glowStyle}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="29" fill={effectiveColor} />
      {renderEyes(40, 8.2, 22.5, 41.5, isWhiteClassic)}
    </svg>
  );
};

export const TokenIcon: React.FC<{
  shape: PlayerState['tokenShape'];
  size?: number;
  className?: string;
}> = ({ shape, size = 12, className = '' }) => {
  switch (shape) {
    case 'crown':
      return <Crown size={size} strokeWidth={2.4} className={className} />;
    case 'car':
      return <Car size={size} strokeWidth={2.4} className={className} />;
    case 'hat':
      return <Shield size={size} strokeWidth={2.4} className={className} />;
    case 'ship':
      return <Ship size={size} strokeWidth={2.4} className={className} />;
    case 'star':
      return <Star size={size} strokeWidth={2.4} className={className} />;
    case 'hex':
    default:
      return <Hexagon size={size} strokeWidth={2.4} className={className} />;
  }
};

/**
 * Glowing mini board preview icon matching image_2f3abaf5.png:
 * Mr. Worldwide (Globe), Death Valley (Skull), Lucky Wheel (Clover), World Wonders (Temple)
 */
export const BoardMapMiniIcon: React.FC<{ mapId: BoardMapId; size?: number; className?: string }> = ({
  mapId,
  size = 86,
  className = '',
}) => {
  const isWonders = mapId === 'WORLD_WONDERS';
  const ringColors =
    mapId === 'DEATH_VALLEY'
      ? ['#65a30d', '#a16207', '#3b82f6', '#dc2626']
      : mapId === 'LUCKY_WHEEL'
        ? ['#475569', '#3b82f6', '#10b981', '#eab308']
      : mapId === 'WORLD_WONDERS'
        ? ['#a16207', '#db2777', '#0ea5e9', '#10b981']
        : mapId === 'CLASSIC'
          ? ['#06b6d4', '#eab308', '#ec4899', '#8b5cf6']
          : ['#22c55e', '#eab308', '#a855f7', '#06b6d4'];

  return (
    <div
      className={`relative flex items-center justify-center rounded-xl border border-[#3d2f5e] bg-[#140e21] ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Colored mini board border frame */}
      <svg width={size} height={size} viewBox="0 0 80 80" className="absolute inset-0">
        {isWonders ? (
          <>
            <rect x="4" y="4" width="32" height="10" rx="2" fill="#4b3e70" />
            <rect x="44" y="4" width="32" height="10" rx="2" fill="#ca8a04" />
            <rect x="66" y="18" width="10" height="22" rx="2" fill="#db2777" />
            <rect x="66" y="44" width="10" height="22" rx="2" fill="#0891b2" />
            <rect x="44" y="66" width="32" height="10" rx="2" fill="#10b981" />
            <rect x="18" y="66" width="22" height="10" rx="2" fill="#2563eb" />
            <rect x="4" y="44" width="10" height="22" rx="2" fill="#92400e" />
            <rect x="4" y="18" width="10" height="22" rx="2" fill="#7c3aed" />
          </>
        ) : mapId === 'WORLD' ? (
          Array.from({ length: 10 }).map((_, i) => {
            const p = 9 + i * 6.2;
            return (
              <React.Fragment key={i}>
                <rect x={p} y={3} width={4.8} height={8} rx={1.1} fill={ringColors[0]} opacity={i % 2 === 0 ? 0.9 : 0.5} />
                <rect x={69} y={p} width={8} height={4.8} rx={1.1} fill={ringColors[1]} opacity={i % 2 === 0 ? 0.9 : 0.5} />
                <rect x={p} y={69} width={4.8} height={8} rx={1.1} fill={ringColors[2]} opacity={i % 2 === 0 ? 0.9 : 0.5} />
                <rect x={3} y={p} width={8} height={4.8} rx={1.1} fill={ringColors[3]} opacity={i % 2 === 0 ? 0.9 : 0.5} />
              </React.Fragment>
            );
          })
        ) : (
          Array.from({ length: 8 }).map((_, i) => {
            const p = 10 + i * 7.6;
            return (
              <React.Fragment key={i}>
                <rect x={p} y={3} width={6} height={8} rx={1.2} fill={ringColors[0]} opacity={i % 2 === 0 ? 0.85 : 0.45} />
                <rect x={69} y={p} width={8} height={6} rx={1.2} fill={ringColors[1]} opacity={i % 2 === 0 ? 0.85 : 0.45} />
                <rect x={p} y={69} width={6} height={8} rx={1.2} fill={ringColors[2]} opacity={i % 2 === 0 ? 0.85 : 0.45} />
                <rect x={3} y={p} width={8} height={6} rx={1.2} fill={ringColors[3]} opacity={i % 2 === 0 ? 0.85 : 0.45} />
              </React.Fragment>
            );
          })
        )}
      </svg>

      {/* Center glowing emblem */}
      {mapId === 'DEATH_VALLEY' ? (
        <svg width={size * 0.44} height={size * 0.44} viewBox="0 0 48 48" className="relative z-10 drop-shadow-[0_0_12px_rgba(239,68,68,0.75)]">
          <path d="M12 32 L36 16 M36 32 L12 16" stroke="#ef5350" strokeWidth="4" strokeLinecap="round" />
          <path d="M24 8 C17 8 13 13 13 19 C13 23 15 26 18 27 L18 31 L30 31 L30 27 C33 26 35 23 35 19 C35 13 31 8 24 8 Z" fill="#f87171" />
          <circle cx="20" cy="19" r="2.6" fill="#140e21" />
          <circle cx="28" cy="19" r="2.6" fill="#140e21" />
        </svg>
      ) : mapId === 'LUCKY_WHEEL' ? (
        <svg width={size * 0.46} height={size * 0.46} viewBox="0 0 48 48" className="relative z-10 drop-shadow-[0_0_12px_rgba(74,222,128,0.75)]">
          <circle cx="19" cy="17" r="7.5" fill="#4ade80" />
          <circle cx="29" cy="17" r="7.5" fill="#4ade80" />
          <circle cx="19" cy="27" r="7.5" fill="#22c55e" />
          <circle cx="29" cy="27" r="7.5" fill="#22c55e" />
          <path d="M24 27 L24 41" stroke="#22c55e" strokeWidth="3.8" strokeLinecap="round" />
        </svg>
      ) : mapId === 'WORLD_WONDERS' ? (
        <svg width={size * 0.46} height={size * 0.46} viewBox="0 0 48 48" className="relative z-10 drop-shadow-[0_0_12px_rgba(251,146,60,0.75)]">
          <polygon points="24,8 42,18 6,18" fill="#fb923c" />
          <rect x="8" y="20" width="32" height="3" rx="1" fill="#f59e0b" />
          <rect x="11" y="24" width="4" height="12" fill="#fdba74" />
          <rect x="19" y="24" width="4" height="12" fill="#fdba74" />
          <rect x="27" y="24" width="4" height="12" fill="#fdba74" />
          <rect x="35" y="24" width="4" height="12" fill="#fdba74" />
          <rect x="6" y="36" width="36" height="5" rx="1.5" fill="#ea580c" />
        </svg>
      ) : mapId === 'CLASSIC' ? (
        <svg width={size * 0.44} height={size * 0.44} viewBox="0 0 48 48" className="relative z-10 drop-shadow-[0_0_12px_rgba(192,168,255,0.75)]">
          <circle cx="24" cy="24" r="16" fill="#c4b5fd" />
          <path d="M13 18 C17 15, 22 14, 24 17 C25 19, 20 22, 18 25 C16 27, 17 31, 15 33 C11 29, 10 23, 13 18 Z" fill="#211638" />
          <path d="M27 14 C32 15, 36 19, 36 24 C36 27, 33 29, 31 32 C29 31, 29 27, 27 25 C25 23, 27 20, 29 19 C28 17, 26 16, 27 14 Z" fill="#211638" />
        </svg>
      ) : (
        <svg width={size * 0.44} height={size * 0.44} viewBox="0 0 48 48" className="relative z-10 drop-shadow-[0_0_12px_rgba(96,165,250,0.75)]">
          <circle cx="24" cy="24" r="16" fill="#5e81f4" />
          <ellipse cx="24" cy="24" rx="7" ry="16" fill="none" stroke="#140e21" strokeWidth="2.2" />
          <path d="M8 24 H40 M10 16 H38 M10 32 H38" stroke="#140e21" strokeWidth="2" />
        </svg>
      )}
    </div>
  );
};

/**
 * Crisp inline SVG circular country flags for all map tiles (zero external URLs).
 */
export const CountryFlag: React.FC<{
  code: NonNullable<BoardSpace['countryCode']>;
  size?: number;
  className?: string;
}> = ({ code, size = 18, className = '' }) => {
  const clipId = `flag-clip-${code}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={`shrink-0 rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.4)] ${className}`}
      aria-label={code}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="16" cy="16" r="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {code === 'BR' && (
          <>
            <rect width="32" height="32" fill="#009c3b" />
            <polygon points="16,4 28,16 16,28 4,16" fill="#ffdf00" />
            <circle cx="16" cy="16" r="5.5" fill="#002776" />
            <path d="M10.8 15.2c3.2-1.2 7.2-.8 10.4 1.3" stroke="#fff" strokeWidth="1.2" fill="none" />
          </>
        )}
        {code === 'IL' && (
          <>
            <rect width="32" height="32" fill="#0038b8" />
            <rect y="5" width="32" height="22" fill="#ffffff" />
            <rect y="7.5" width="32" height="2.4" fill="#0038b8" />
            <rect y="22.1" width="32" height="2.4" fill="#0038b8" />
            <polygon points="16,10.5 20.5,18.2 11.5,18.2" fill="none" stroke="#0038b8" strokeWidth="1.4" />
            <polygon points="16,21.5 20.5,13.8 11.5,13.8" fill="none" stroke="#0038b8" strokeWidth="1.4" />
          </>
        )}
        {code === 'IN' && (
          <>
            <rect y="0" width="32" height="11" fill="#ff9933" />
            <rect y="11" width="32" height="10" fill="#ffffff" />
            <rect y="21" width="32" height="11" fill="#138808" />
            <circle cx="16" cy="16" r="3.8" fill="none" stroke="#000080" strokeWidth="1.2" />
            <circle cx="16" cy="16" r="1" fill="#000080" />
          </>
        )}
        {code === 'IT' && (
          <>
            <rect x="0" width="11" height="32" fill="#009246" />
            <rect x="11" width="10" height="32" fill="#f1f2f1" />
            <rect x="21" width="11" height="32" fill="#ce2b37" />
          </>
        )}
        {code === 'DE' && (
          <>
            <rect y="0" width="32" height="11" fill="#18181b" />
            <rect y="11" width="32" height="10" fill="#dd0000" />
            <rect y="21" width="32" height="11" fill="#ffce00" />
          </>
        )}
        {code === 'CN' && (
          <>
            <rect width="32" height="32" fill="#de2910" />
            <g fill="#ffde00" transform="translate(3.5 7) scale(1.65)">
              <polygon
                points="0,-1 0.2245,-0.309 0.9511,-0.309 0.3633,0.118 0.5878,0.809 0,0.382 -0.5878,0.809 -0.3633,0.118 -0.9511,-0.309 -0.2245,-0.309"
                transform="translate(5 5) scale(3)"
              />
              <polygon
                points="0,-1 0.2245,-0.309 0.9511,-0.309 0.3633,0.118 0.5878,0.809 0,0.382 -0.5878,0.809 -0.3633,0.118 -0.9511,-0.309 -0.2245,-0.309"
                transform="translate(10 2) rotate(-120.96)"
              />
              <polygon
                points="0,-1 0.2245,-0.309 0.9511,-0.309 0.3633,0.118 0.5878,0.809 0,0.382 -0.5878,0.809 -0.3633,0.118 -0.9511,-0.309 -0.2245,-0.309"
                transform="translate(12 4) rotate(-98.13)"
              />
              <polygon
                points="0,-1 0.2245,-0.309 0.9511,-0.309 0.3633,0.118 0.5878,0.809 0,0.382 -0.5878,0.809 -0.3633,0.118 -0.9511,-0.309 -0.2245,-0.309"
                transform="translate(12 7) rotate(-74.05)"
              />
              <polygon
                points="0,-1 0.2245,-0.309 0.9511,-0.309 0.3633,0.118 0.5878,0.809 0,0.382 -0.5878,0.809 -0.3633,0.118 -0.9511,-0.309 -0.2245,-0.309"
                transform="translate(10 9) rotate(-51.34)"
              />
            </g>
          </>
        )}
        {code === 'FR' && (
          <>
            <rect x="0" width="11" height="32" fill="#0055a4" />
            <rect x="11" width="10" height="32" fill="#ffffff" />
            <rect x="21" width="11" height="32" fill="#ef4135" />
          </>
        )}
        {code === 'JP' && (
          <>
            <rect width="32" height="32" fill="#ffffff" />
            <circle cx="16" cy="16" r="7" fill="#bc002d" />
          </>
        )}
        {code === 'GB' && (
          <>
            <rect width="32" height="32" fill="#012169" />
            <path d="M0 0L32 32M32 0L0 32" stroke="#fff" strokeWidth="5.5" />
            <path d="M0 0L32 32M32 0L0 32" stroke="#c8102e" strokeWidth="2.8" />
            <path d="M16 0V32M0 16H32" stroke="#fff" strokeWidth="8" />
            <path d="M16 0V32M0 16H32" stroke="#c8102e" strokeWidth="4.6" />
          </>
        )}
        {code === 'US' && (
          <>
            <rect width="32" height="32" fill="#ffffff" />
            {[0, 5, 10, 15, 20, 25, 30].map((y) => (
              <rect key={y} y={y} width="32" height="2.6" fill="#b22234" />
            ))}
            <rect width="16" height="17" fill="#3c3b6e" />
            {[4, 8, 12].map((cx) =>
              [4, 8.5, 13].map((cy) => (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1" fill="#ffffff" />
              ))
            )}
          </>
        )}
        {code === 'CA' && (
          <>
            <rect x="0" width="8" height="32" fill="#d80621" />
            <rect x="8" width="16" height="32" fill="#ffffff" />
            <rect x="24" width="8" height="32" fill="#d80621" />
            <path d="M16 9 L18 14 L22 13 L19 18 L21 20 L17 20 L17 23 L15 23 L15 20 L11 20 L13 18 L10 13 L14 14 Z" fill="#d80621" />
          </>
        )}
        {code === 'TR' && (
          <>
            <rect width="32" height="32" fill="#e30a17" />
            <circle cx="14" cy="16" r="6.5" fill="#ffffff" />
            <circle cx="16" cy="16" r="5.2" fill="#e30a17" />
            <circle cx="21.5" cy="16" r="2.2" fill="#ffffff" />
          </>
        )}
        {code === 'RO' && (
          <>
            <rect x="0" width="11" height="32" fill="#002b7f" />
            <rect x="11" width="10" height="32" fill="#fcd116" />
            <rect x="21" width="11" height="32" fill="#ce1126" />
          </>
        )}
        {code === 'IE' && (
          <>
            <rect x="0" width="11" height="32" fill="#169b62" />
            <rect x="11" width="10" height="32" fill="#ffffff" />
            <rect x="21" width="11" height="32" fill="#ff883e" />
          </>
        )}
        {code === 'JO' && (
          <>
            <rect y="0" width="32" height="11" fill="#111111" />
            <rect y="11" width="32" height="10" fill="#ffffff" />
            <rect y="21" width="32" height="11" fill="#007a3d" />
            <polygon points="0,0 16,16 0,32" fill="#ce1126" />
            <circle cx="5.5" cy="16" r="2" fill="#ffffff" />
          </>
        )}
        {code === 'PE' && (
          <>
            <rect x="0" width="11" height="32" fill="#d91023" />
            <rect x="11" width="10" height="32" fill="#ffffff" />
            <rect x="21" width="11" height="32" fill="#d91023" />
          </>
        )}
        {code === 'MX' && (
          <>
            <rect x="0" width="11" height="32" fill="#006847" />
            <rect x="11" width="10" height="32" fill="#ffffff" />
            <rect x="21" width="11" height="32" fill="#ce1126" />
            <circle cx="16" cy="16" r="3" fill="#8d6e63" />
          </>
        )}
      </g>
    </svg>
  );
};

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [29, 29],
    [71, 71],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [29, 29],
    [71, 29],
    [29, 71],
    [71, 71],
  ],
  5: [
    [29, 29],
    [71, 29],
    [50, 50],
    [29, 71],
    [71, 71],
  ],
  6: [
    [29, 24],
    [71, 24],
    [29, 50],
    [71, 50],
    [29, 76],
    [71, 76],
  ],
};

/**
 * Crisp rounded white SVG mini-die for decorative UI buttons (title screen, etc.).
 * The main game board uses the full Three.js WebGL Dice3DPair component.
 */
export const DieFace: React.FC<{
  value: number;
  size?: number;
  rolling?: boolean;
  tilt?: 'left' | 'right' | 'none';
}> = ({ value, size = 28 }) => {
  const safeVal = Math.min(6, Math.max(1, value));
  const pips = PIP_LAYOUTS[safeVal];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="shrink-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)]"
      aria-label={`Die showing ${safeVal}`}
    >
      <rect x="6" y="10" width="88" height="86" rx="22" fill="#cfc9dc" />
      <rect x="6" y="4" width="88" height="84" rx="22" fill="#f8f8fc" />
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={6 + cx * 0.88} cy={4 + cy * 0.84} r="8.2" fill="#110f19" />
      ))}
    </svg>
  );
};
