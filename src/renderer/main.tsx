// first: under Tauri this builds window.dzz before any store reads from it
import './tauri-adapter'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { initPixelUnits } from './utils/dpr'
import { installClickSounds } from './utils/sound'

// Fonts are bundled so the terminal never measures a fallback font
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/600.css'
import '@fontsource/jetbrains-mono/700.css'
import '@fontsource/silkscreen/400.css'
import '@fontsource/press-start-2p/400.css'
import '@fontsource-variable/geist'
import '@fontsource/tiny5/400.css'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/sora'

import './styles/global.css'
import './styles/theme.css'
import './styles/animations.css'
import './styles/pixel.css'
import './styles/titlebar.css'
import './styles/panel.css'
import './styles/sidebar.css'
import './styles/loadout.css'
import './styles/polish.css'
import './styles/refine.css'
import './styles/brand.css'
import './styles/dialogs.css'

initPixelUnits()
installClickSounds()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
