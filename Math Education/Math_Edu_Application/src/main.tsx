import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import App from '@/App'
import { RecetteProvider } from '@/state/RecetteProvider'
import { SessionProvider } from '@/state/SessionProvider'
// Polices auto-hebergees (sprint 6) : aucune requete vers Google Fonts, donc
// aucune adresse IP d'eleve transmise a un tiers (RGPD).
import '@fontsource-variable/inter'
import '@fontsource-variable/fraunces/opsz.css'
// Polices rondes de Vif et colore (sprint C9), chargees seulement si
// l'ambiance les demande (le navigateur ne telecharge une police qu'utilisee).
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import '@/styles/themes.css'
import '@/index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <RecetteProvider>
          <App />
        </RecetteProvider>
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
