import SEO from '../components/SEO'
import Footer from '../components/Footer'
import ActivarAvisos from '../components/ActivarAvisos'
import './Avisos.css'

// /avisos: página para activar las notificaciones push (sin app) y explicar
// cómo funcionan. Enlazada desde la campana de la cabecera.
const QUE = [
  { icono: '⏳', titulo: 'Porra', texto: 'Una hora antes de cada partido, para que no se te pase hacer tu pronóstico.' },
  { icono: '🔥', titulo: 'Previa', texto: 'En cuanto publicamos la previa del partido: once probable, datos y todo lo que hay que saber.' },
  { icono: '⭐', titulo: 'Notas', texto: 'Al acabar el partido, para que pongas nota a los jugadores del Real Zaragoza.' },
]
const PREGUNTAS = [
  ['¿Tengo que descargar una app?', 'No. Los avisos llegan a través del navegador (Chrome, Safari, Edge, Firefox…) aunque tengas rzhub.es cerrada.'],
  ['¿Es gratis?', 'Sí, totalmente gratis. Solo necesitas tu cuenta de RZ Hub, que también es gratis.'],
  ['¿Por qué tengo que iniciar sesión?', 'Así los avisos van ligados a tu cuenta y podemos mandarte solo lo que te interesa.'],
  ['¿Cuántos avisos voy a recibir?', 'Pocos: como mucho dos o tres por partido, y solo de lo que tú elijas.'],
  ['¿Cómo los quito?', 'Vuelve a esta página, pulsa «Cambiar» y desmarca todo. También puedes bloquear las notificaciones de rzhub.es en los ajustes del navegador.'],
]

export default function Avisos() {
  return (
    <div className="avisos-page">
      <SEO title="Avisos del Real Zaragoza en tu móvil, gratis y sin app | RZ Hub"
        description="Activa las notificaciones de RZ Hub y recibe en tu móvil toda la actualidad del Real Zaragoza: la previa de cada partido, la porra antes del saque y las notas al acabar. Gratis y sin descargar nada."
        path="/avisos" />
      <div className="avisos-page__contenedor">
        <header className="avisos-page__cabecera">
          <p className="avisos-page__eyebrow">🔔 Avisos de RZ Hub</p>
          <h1 className="avisos-page__titulo">Toda la actualidad del <span>Real Zaragoza</span> en un clic</h1>
          <p className="avisos-page__intro">Recibe en tu móvil la previa de cada partido, el recordatorio de la porra y las notas al acabar. Gratis y sin descargar ninguna app: solo necesitas tu cuenta de RZ Hub.</p>
        </header>

        <ActivarAvisos className="avisos-page__tarjeta" />

        <section className="avisos-page__bloque">
          <h2>Qué te avisamos</h2>
          <ul className="avisos-page__que">
            {QUE.map(q => (
              <li key={q.titulo}><span aria-hidden="true">{q.icono}</span><div><b>{q.titulo}</b><p>{q.texto}</p></div></li>
            ))}
          </ul>
        </section>

        <section className="avisos-page__bloque">
          <h2>Cómo activarlos</h2>
          <div className="avisos-page__pasos">
            <div>
              <h3>Android y ordenador</h3>
              <ol>
                <li>Inicia sesión con tu cuenta de RZ Hub y pulsa <b>«Activar»</b> arriba.</li>
                <li>Elige qué avisos quieres y pulsa <b>«Guardar avisos»</b>.</li>
                <li>Cuando el navegador te pregunte, dale a <b>«Permitir»</b>.</li>
              </ol>
            </div>
            <div>
              <h3>iPhone y iPad</h3>
              <ol>
                <li>Abre rzhub.es en <b>Safari</b>.</li>
                <li>Pulsa <b>Compartir</b> y luego <b>«Añadir a pantalla de inicio»</b>.</li>
                <li>Abre RZ Hub desde ese icono, inicia sesión, entra en esta página y pulsa <b>«Activar»</b>.</li>
              </ol>
              <p className="avisos-page__nota">Apple solo permite avisos de webs añadidas a la pantalla de inicio (iOS 16.4 o posterior).</p>
            </div>
          </div>
        </section>

        <section className="avisos-page__bloque">
          <h2>Preguntas frecuentes</h2>
          <dl className="avisos-page__faq">
            {PREGUNTAS.map(([p, r]) => <div key={p}><dt>{p}</dt><dd>{r}</dd></div>)}
          </dl>
        </section>
      </div>
      <Footer />
    </div>
  )
}
