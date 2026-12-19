import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.jsx'

// Las etiquetas SEO escritas en el HTML (index.html y las páginas que genera
// scripts/prerender-seo.mjs) son para quien no ejecuta JavaScript (WhatsApp,
// X, Telegram…). En el navegador las pone cada página con <SEO>, así que se
// quitan para que no queden duplicadas.
document.querySelectorAll('[data-seo-static]').forEach(el => el.remove())

// Tras un despliegue, una pestaña abierta con la versión anterior pide al
// cambiar de página archivos (Porra, Vestuario Blanquillo…) que ya no
// existen y la página se queda en blanco hasta recargar a mano. Si pasa,
// recarga sola una vez (como mucho cada 30 s, para no entrar en bucle).
window.addEventListener('vite:preloadError', e => {
  let ultima = 0
  try { ultima = Number(sessionStorage.getItem('rzhub_recarga_version')) || 0 } catch { /* sin almacenamiento */ }
  if (Date.now() - ultima < 30000) return
  try { sessionStorage.setItem('rzhub_recarga_version', String(Date.now())) } catch { /* sin almacenamiento */ }
  e.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
        <Analytics />
        <SpeedInsights />
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>,
)