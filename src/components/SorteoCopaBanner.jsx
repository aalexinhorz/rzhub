import { Link } from 'react-router-dom'
import './SorteoCopaBanner.css'

// Banner del simulador del sorteo de Copa (/sorteo-copa). Lo decide HomeBanners.
export default function SorteoCopaBanner() {
  return (
    <Link to="/sorteo-copa" className="sorteo-banner">
      <span className="sorteo-banner__icono" aria-hidden="true">🎱</span>
      <span className="sorteo-banner__texto">
        <strong>¿Contra quién nos toca en la Copa?</strong>
        <span className="sorteo-banner__sub">Haz el sorteo de dieciseisavos antes que nadie y descubre los posibles rivales del Real Zaragoza.</span>
      </span>
      <span className="sorteo-banner__enlace">Haz el sorteo</span>
    </Link>
  )
}
