import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { initLocale } from '@/i18n/locale'

import App from './App'

import './index.css'

initLocale()

const root = document.getElementById('root')
if (!root) throw new Error('Root element #root not found')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
