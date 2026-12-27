import { useSyncExternalStore } from 'react'

const OVERRIDE_KEY = 'manualOverride'
const rad = Math.PI / 180

/** Clock fallback in the device's time zone: day runs 06:15 to 18:30. */
function clockIsDay(now: Date) {
  const minutes = now.getHours() * 60 + now.getMinutes()
  return minutes >= 6 * 60 + 15 && minutes < 18 * 60 + 30
}

/** Is the sun above the horizon here? Computed locally, so coordinates never leave the browser. */
function sunIsUp(lat: number, lon: number, now: Date) {
  const d = now.getTime() / 86_400_000 - 10_957.5 // days since J2000
  const g = (357.529 + 0.98560028 * d) * rad
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
  const tilt = 23.439 * rad
  const dec = Math.asin(Math.sin(tilt) * Math.sin(L))
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(L), Math.cos(L))
  const hourAngle = (280.46061837 + 360.98564736629 * d + lon) * rad - ra
  const altitude = Math.asin(
    Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(hourAngle),
  )
  return altitude > -0.833 * rad
}

function readOverride(): boolean | null {
  try {
    const value = sessionStorage.getItem(OVERRIDE_KEY)
    return value === null ? null : value === 'day'
  } catch {
    return null
  }
}

let override = readOverride()
let coords: GeolocationCoordinates | null = null
let asked = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

function getSnapshot() {
  if (override !== null) return override
  const now = new Date()
  return coords ? sunIsUp(coords.latitude, coords.longitude, now) : clockIsDay(now)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!asked) {
    asked = true
    navigator.geolocation?.getCurrentPosition(
      (position) => {
        coords = position.coords
        emit()
      },
      () => {}, // denied or unavailable: keep the clock fallback
      { timeout: 8000, maximumAge: 3_600_000 },
    )
  }
  const timer = window.setInterval(listener, 60_000) // follow sunrise and sunset
  return () => {
    listeners.delete(listener)
    window.clearInterval(timer)
  }
}

function toggle() {
  override = !getSnapshot()
  try {
    sessionStorage.setItem(OVERRIDE_KEY, override ? 'day' : 'night')
  } catch {
    // storage blocked: the choice still lasts until reload
  }
  emit()
}

export function useDayNight() {
  return { isDay: useSyncExternalStore(subscribe, getSnapshot), toggle }
}
