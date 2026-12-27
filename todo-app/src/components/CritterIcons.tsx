interface IconProps {
  size?: number
  className?: string
}

/** A tiny kawaii rat — each quest is one rat to catch. */
export function RatIcon({ size = 20, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M24 20c4 0 5 4 3 6" stroke="#e7a7b3" strokeWidth="2" strokeLinecap="round" />
      <circle cx="9" cy="12" r="4" fill="#e7a7b3" />
      <circle cx="9" cy="12" r="2.1" fill="#f7c6cf" />
      <circle cx="18" cy="11" r="3.6" fill="#e7a7b3" />
      <circle cx="18" cy="11" r="1.9" fill="#f7c6cf" />
      <ellipse cx="14" cy="19" rx="9" ry="7" fill="#a9a3a6" />
      <ellipse cx="12.5" cy="20.5" rx="5.5" ry="4" fill="#d6cfd0" />
      <circle cx="8" cy="17" r="1.2" fill="#5b4032" />
      <circle cx="5.5" cy="19.5" r="1" fill="#e88c9c" />
      <path d="M11 22.5q2 1.2 4 0" stroke="#5b4032" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M16 25.5l1.5 2M20 25l1.5 2" stroke="#8a6c5c" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** Chibi orange tabby cat, optionally mid-stride. */
export function OrangeCatIcon({ size = 46, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* tail */}
      <path
        d="M13 30C7 29 4 22 8 17c2-2 5-1 5 2"
        stroke="#f2954a"
        strokeWidth="4.5"
        strokeLinecap="round"
        className="cat-tail"
      />
      {/* back legs */}
      <path d="M21 35l-3 8M28 35l3 8M43 35l-4 8M49 34l4 8" stroke="#e07f38" strokeWidth="4" strokeLinecap="round" className="cat-legs" />
      {/* body */}
      <ellipse cx="35" cy="29" rx="19" ry="11" fill="#f9a35b" />
      <ellipse cx="35" cy="33" rx="12" ry="5.5" fill="#fff0dc" />
      {/* stripes */}
      <path d="M28 20v4M35 19v5M42 20v4" stroke="#e07f38" strokeWidth="2.4" strokeLinecap="round" />
      {/* head */}
      <path d="M44 14l3-8 7 6M57 14l4-7 5 8" fill="#f9a35b" />
      <path d="M46 11l1.5-4 3.5 3M58 11l2-3.5 3 4" fill="#f7c6cf" />
      <circle cx="54" cy="19" r="11" fill="#f9a35b" />
      <ellipse cx="55" cy="22" rx="6" ry="4.5" fill="#fff0dc" />
      {/* face */}
      <circle cx="50" cy="18" r="1.4" fill="#5b4032" />
      <circle cx="58" cy="18" r="1.4" fill="#5b4032" />
      <circle cx="47.5" cy="21" r="1.8" fill="#f7b7b0" opacity="0.75" />
      <circle cx="60.5" cy="21" r="1.8" fill="#f7b7b0" opacity="0.75" />
      <path d="M53 21.5l1.5 1.2 1.5-1.2" stroke="#5b4032" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M52 24.5q2 1.6 4 0" stroke="#5b4032" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M45 22l-5 1M45 24l-5 2" stroke="#fff0dc" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}

export function SunIcon({ size = 34, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <g stroke="#f7c46a" strokeWidth="2.2" strokeLinecap="round">
        <path d="M20 3v4M20 33v4M3 20h4M33 20h4M8 8l3 3M29 29l3 3M32 8l-3 3M11 29l-3 3" />
      </g>
      <circle cx="20" cy="20" r="11" fill="#ffd98a" stroke="#f7c46a" strokeWidth="1.5" />
      <circle cx="16.5" cy="18.5" r="1.1" fill="#7a583c" />
      <circle cx="23.5" cy="18.5" r="1.1" fill="#7a583c" />
      <circle cx="14" cy="21" r="1.7" fill="#f7a89d" opacity="0.8" />
      <circle cx="26" cy="21" r="1.7" fill="#f7a89d" opacity="0.8" />
      <path d="M17.5 22.5q2.5 2.4 5 0" stroke="#7a583c" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export function MoonIcon({ size = 34, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path d="M26 6a14 14 0 108 24 12 12 0 01-8-24z" fill="#f5e7c6" stroke="#e6d3a7" strokeWidth="1.5" />
      <circle cx="18" cy="19" r="1.1" fill="#7a583c" />
      <path d="M15 23q2 1.6 4 0" stroke="#7a583c" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="14.5" cy="21.5" r="1.4" fill="#f7b7b0" opacity="0.7" />
      <path d="M31 9l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#f7d791" />
      <circle cx="33" cy="27" r="1.3" fill="#f7d791" />
    </svg>
  )
}

export function PawIcon({ size = 16, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="6.5" cy="9" r="2" fill="currentColor" />
      <circle cx="10.5" cy="6" r="2" fill="currentColor" />
      <circle cx="15" cy="6.5" r="2" fill="currentColor" />
      <circle cx="18.5" cy="10" r="1.9" fill="currentColor" />
      <path d="M12 11.5c3.5 0 6 2.4 6 5 0 2-1.6 3.2-3.4 3.2-1 0-1.7-.4-2.6-.4s-1.6.4-2.6.4C7.6 19.7 6 18.5 6 16.5c0-2.6 2.5-5 6-5z" fill="currentColor" />
    </svg>
  )
}
