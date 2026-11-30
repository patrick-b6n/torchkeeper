import type { Settings } from '@/store/settings'

/** Short-long-short: noticeable on a table, not alarming. */
export const VIBRATION_PATTERN = [80, 60, 160]

let audio: AudioContext | null = null

/** A low two-note chime made with Web Audio, so no sound file has to be shipped. */
export function chime(): void {
  const Context = globalThis.AudioContext
  if (!Context) return
  audio ??= new Context()
  const ctx = audio
  if (ctx.state === 'suspended') void ctx.resume()
  const start = ctx.currentTime
  for (const [offset, frequency] of [
    [0, 392],
    [0.16, 294],
  ] as const) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start + offset)
    gain.gain.exponentialRampToValueAtTime(0.25, start + offset + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.35)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start + offset)
    osc.stop(start + offset + 0.4)
  }
}

/**
 * Buzzes and/or chimes for a new event alert, as the settings allow. Fails quietly where
 * the browser has no vibration or audio support (or blocks it).
 */
export function alertFeedback(settings: Pick<Settings, 'sound' | 'vibration'>): void {
  try {
    if (settings.vibration && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBRATION_PATTERN)
    }
    if (settings.sound) chime()
  } catch {
    // Feedback is a nice-to-have; never let it break the game.
  }
}

/** Whether this browser can vibrate at all (most desktop and iOS browsers can't). */
export function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
}
