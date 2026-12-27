import { MoonIcon, OrangeCatIcon, RatIcon, SunIcon } from './CritterIcons'

interface ForestBackdropProps {
  isDay: boolean
  pounceKey: number
}

const v = (name: string) => `var(--${name})`

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-18-50h36v45l22 15h-24l-10-10-12 12h-30l18-20z" fill={v('wood-line')} />
      <path d="M-80-130h30v-30h100v30h30v60h-30v24h-100v-24h-30z" fill={v('leaf')} />
      <path d="M-56-136h36v-14h44v26h28v18h-40v-12h-32v14h-36z" fill={v('leaf-hi')} />
    </g>
  )
}

function Lily({ x, y, r = 22 }: { x: number; y: number; r?: number }) {
  return <path d={`M${x} ${y}l${r} ${-r / 3}a${r} ${r * 0.6} 0 1 0 0 ${r / 1.5}z`} fill={v('lily')} />
}

const STONES = [[500, 190], [560, 165], [625, 180], [120, 210], [190, 185], [1000, 195], [430, 640], [1040, 385]]
const RIPPLES = [[120, 420], [380, 330], [620, 640], [840, 320], [1060, 600], [1290, 390], [300, 700], [760, 720]]
const PLANKS = Array.from({ length: 19 }, (_, i) => i)
const FIREFLIES = [[260, 280], [520, 250], [900, 230], [1180, 300], [700, 690], [400, 520]]

/** Fixed kawaii forest village backdrop with the orange cat chasing a tiny rat. */
export function ForestBackdrop({ isDay, pounceKey }: ForestBackdropProps) {
  return (
    <div className={`forest-backdrop ${isDay ? 'forest-day' : 'forest-night'}`} aria-hidden="true">
      <div className="forest-celestial">
        {isDay ? <SunIcon size={44} className="celestial-bob" /> : <MoonIcon size={44} className="celestial-bob" />}
      </div>

      <svg className="forest-scene" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
        {/* banks */}
        <path d="M0 0H1440V250L1180 290 1000 240 760 270 520 225 250 280 0 250Z" fill={v('grass')} />
        <path d="M0 0H420L330 90 150 120 0 190ZM800 0H1180L1100 110 900 90Z" fill={v('grass-hi')} />
        <path d="M0 810L220 760 520 800 900 770 1180 805 1440 765V900H0Z" fill={v('grass')} />

        {/* ripples */}
        {RIPPLES.map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}h60v8h-60zM${x + 30} ${y + 18}h50v8h-50z`} fill={v('water-hi')} opacity="0.55" />
        ))}

        {/* diagonal footbridge: shadow, deck, plank seams, posts */}
        <path d="M-40 300L60 210 1480 650 1400 770Z" fill={v('water-deep')} transform="translate(0 36)" />
        <path d="M-40 300L60 210 1480 650 1400 770Z" fill={v('wood')} />
        {PLANKS.map((i) => (
          <path key={i} d={`M${60 + i * 75} ${210 + i * 23.2}l-100 90`} stroke={v(i % 3 ? 'wood-line' : 'wood-hi')} strokeWidth="7" />
        ))}
        {[1, 5, 9, 13, 17].map((i) => (
          <g key={i} fill={v('wood-line')}>
            <rect x={52 + i * 75} y={160 + i * 23.2} width="18" height="62" />
            <rect x={-48 + i * 75} y={268 + i * 23.2} width="18" height="62" />
          </g>
        ))}

        {STONES.map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}h36l12 10v12l-12 8h-36l-10-10v-10z`} fill={v('stone')} />
        ))}
        <Lily x={600} y={520} r={34} />
        <Lily x={655} y={565} />
        <Lily x={545} y={580} r={18} />
        <Lily x={900} y={350} />
        <Lily x={230} y={560} r={28} />

        {/* bench on the far bank */}
        <g fill={v('wood-line')}>
          <path d="M800 130h160v14H800zM800 154h160v14H800zM815 130h12v92h-12zM933 130h12v92h-12z" />
          <path d="M790 185h180v18H790z" fill={v('wood')} />
        </g>

        <Tree x={330} y={220} s={1.15} />
        <Tree x={1180} y={230} s={1.3} />
        <Tree x={20} y={190} />
        <Tree x={780} y={930} />

        {/* red roof in the near corner */}
        <path d="M0 690L90 660 260 780 190 900H0Z" fill={v('roof')} />
        <path d="M0 690L90 660 260 780" fill="none" stroke={v('wood-hi')} strokeWidth="16" />

        {!isDay && FIREFLIES.map(([x, y]) => (
          <g key={`${x}-${y}`} fill={v('glow')}>
            <circle cx={x} cy={y} r="14" opacity="0.25" />
            <rect x={x - 4} y={y - 4} width="8" height="8" />
          </g>
        ))}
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
