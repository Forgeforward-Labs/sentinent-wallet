import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// sidepanel.html is reused both for the real docked side panel (should fill
// whatever width Chrome gives it) and for windowed popups — the toolbar
// popup and the tx/connect approval window (opened with ?window=1 — see
// background/index.ts) — which need a fixed intrinsic size because percentage
// / vh heights don't reliably resolve against these programmatically-sized
// extension popup windows.
const isRealSidePanel =
  document.documentElement.dataset.layoutMode === 'sidepanel' &&
  !new URLSearchParams(window.location.search).has('window');
document.documentElement.dataset.sizing = isRealSidePanel ? 'fluid' : 'fixed';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
