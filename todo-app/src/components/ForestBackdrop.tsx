import { MoonIcon, OrangeCatIcon, RatIcon, SunIcon } from './CritterIcons'

interface ForestBackdropProps {
  isDay: boolean
  pounceKey: number
}

function Tree({ x, y, s = 1, tone = 'a' }: { x: number; y: number; s?: number; tone?: 'a' | 'b' }) {
  const canopy = tone === 'a' ? 'var(--tree-a)' : 'var(--tree-b)'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-5" y="-30" width="10" height="34" rx="5" fill="var(--trunk)" />
      <circle cx="0" cy="-52" r="30" fill={canopy} />
      <circle cx="-22" cy="-38" r="22" fill={canopy} />
      <circle cx="22" cy="-38" r="22" fill={canopy} />
      <circle cx="-10" cy="-64" r="12" fill="var(--tree-hi)" opacity="0.6" />
      <circle cx="12" cy="-44" r="10" fill="var(--tree-hi)" opacity="0.45" />
    </g>
  )
}

function Cottage({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-28" y="-32" width="56" height="38" rx="9" fill="var(--cottage)" stroke="var(--cottage-line)" strokeWidth="2" />
      <path d="M-36 -30L0 -56l36 26z" fill="var(--roof)" stroke="var(--roof-line)" strokeWidth="2" strokeLinejoin="round" />
      <rect x="12" y="-52" width="9" height="14" rx="3" fill="var(--roof-line)" />
      <rect x="-18" y="-20" width="15" height="15" rx="6" fill="var(--window)" />
      <rect x="8" y="-14" width="14" height="20" rx="6" fill="var(--door)" />
      <circle cx="19" cy="-4" r="1.5" fill="var(--cottage)" />
    </g>
  )
}

/** Fixed kawaii forest village backdrop with the orange cat chasing a tiny rat. */
export function ForestBackdrop({ isDay, pounceKey }: ForestBackdropProps) {
  return (
    <div className={`forest-backdrop ${isDay ? 'forest-day' : 'forest-night'}`} aria-hidden="true">
      <div className="forest-celestial">
        {isDay ? <SunIcon size={44} className="celestial-bob" /> : <MoonIcon size={44} className="celestial-bob" />}
      </div>

      <svg className="forest-scene" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
        {/* distant hills */}
        <path d="M0 560Q240 440 500 520T1000 490T1440 540V900H0Z" fill="var(--hill-far)" />
        <path d="M0 640Q300 540 640 610T1240 570T1440 620V900H0Z" fill="var(--hill-mid)" />
        {/* village tucked into the hills */}
        <Cottage x={230} y={640} s={0.95} />
        <Cottage x={1210} y={626} s={0.85} />
        <Tree x={90} y={660} s={1.15} tone="a" />
        <Tree x={350} y={655} s={0.8} tone="b" />
        <Tree x={1090} y={640} s={0.85} tone="a" />
        <Tree x={1360} y={668} s={1.1} tone="b" />
        {/* foreground meadow */}
        <path d="M0 700Q360 655 720 700T1440 680V900H0Z" fill="var(--meadow)" />
        <Tree x={45} y={760} s={1.35} tone="b" />
        <Tree x={1400} y={770} s={1.3} tone="a" />
        {/* little flowers & mushrooms */}
        <g fill="var(--flower)">
          <circle cx="170" cy="742" r="4" /><circle cx="184" cy="752" r="3" />
          <circle cx="520" cy="730" r="3.5" /><circle cx="940" cy="724" r="4" />
          <circle cx="1270" cy="748" r="3.5" />
        </g>
        <g>
          <rect x="290" y="740" width="5" height="8" rx="2" fill="var(--cottage)" />
          <path d="M282 741q8-11 16 0z" fill="var(--roof)" />
          <rect x="1130" y="732" width="5" height="8" rx="2" fill="var(--cottage)" />
          <path d="M1122 733q8-11 16 0z" fill="var(--roof)" />
        </g>
      </svg>

      <div className="forest-ground">
        <div className="critter-track">
          <div key={`cat-${pounceKey}`} className={`critter critter-cat ${pounceKey > 0 ? 'cat-hop' : ''}`}>
            <OrangeCatIcon size={64} />
          </div>
          <div className="critter critter-rat">
            <RatIcon size={28} />
          </div>
        </div>
      </div>
    </div>
  )
}
