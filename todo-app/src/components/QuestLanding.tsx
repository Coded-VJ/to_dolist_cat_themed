import { Loader2, Moon } from 'lucide-react'
import { MoonIcon, OrangeCatIcon, PawIcon, RatIcon, SunIcon } from './CritterIcons'

interface QuestLandingProps {
  title: string
  canStart: boolean
  starting: boolean
  onStart: () => void
  waitingOn?: string | null
}

export function QuestLanding({ title, canStart, starting, onStart, waitingOn }: QuestLandingProps) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-xl flex-col justify-center px-4 py-8">
      <div className="cat-ears theme-card overflow-hidden p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex items-center justify-center gap-2">
          {canStart ? <SunIcon size={30} className="celestial-bob" /> : <MoonIcon size={30} className="celestial-bob" />}
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--ink-brown-muted)]">
            {canStart ? 'A new day is ready' : 'Moonlit clearing'}
          </span>
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink-brown)] sm:text-3xl">
          {title} awaits
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--ink-brown-muted)]">
          Every quest is a tiny rat. Start the day and let the orange cat pounce.
        </p>

        <div className="landing-chase cat-hover my-6 border border-[var(--border-peach)]">
          <div className="critter critter-cat"><OrangeCatIcon size={68} /></div>
          <div className="critter critter-rat"><RatIcon size={28} /></div>
        </div>

        {canStart ? (
          <button
            type="button"
            onClick={onStart}
            disabled={starting}
            className="theme-btn cat-hover inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-extrabold"
          >
            {starting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Waking the forest...
              </>
            ) : (
              <>
                <SunIcon size={18} />
                Start quest
              </>
            )}
          </button>
        ) : (
          <p className="inline-flex items-center gap-2 rounded-2xl bg-[var(--card-peach)] px-4 py-3 text-xs font-semibold text-[var(--ink-brown-muted)]">
            <Moon size={15} aria-hidden="true" />
            Waiting for {waitingOn || 'the host'} to start today&apos;s quest
          </p>
        )}

        <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-orange-strong)]">
          <PawIcon size={13} />
          Catch a rat by finishing its quest
        </p>
      </div>
    </div>
  )
}
