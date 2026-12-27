import { useDayNight } from '../hooks/useDayNight'
import { MoonIcon, SunIcon } from './CritterIcons'

export function ThemeToggle() {
  const { isDay, toggle } = useDayNight()
  const label = isDay ? 'Switch to night' : 'Switch to day'
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className="theme-toggle">
      {isDay ? <SunIcon size={32} /> : <MoonIcon size={32} />}
    </button>
  )
}
