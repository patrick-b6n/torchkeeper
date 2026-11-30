import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Lazy screens (#15) would suspend on first render; tests use the same screens eagerly.
vi.mock('@/screens/lazyScreens', () => import('./eagerScreens'))

afterEach(() => {
  cleanup()
})
