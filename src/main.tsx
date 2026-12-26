import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './ux-workout.css'
import App from './App.tsx'
import { startWeeklyTheme } from './lib/weeklyTheme'

startWeeklyTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
