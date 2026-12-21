// Cuerpo de un artículo de /noticias con formato sencillo (lo que escribe
// Redacción con sus botones):
//   línea en blanco      → párrafo nuevo
//   **texto**            → negrita
//   > texto              → cita destacada (amarilla, en cursiva)
//   ## texto             → subtítulo
//   ![pie de foto](url)  → imagen a lo ancho (pie opcional)
// Un texto sin marcas sale como siempre: párrafos.
import { bloquesDe } from '../lib/articuloFormato'

// Negritas y enlaces (las direcciones https://… se pueden pulsar).
function enLinea(t, clave) {
  return String(t).split(/(\*\*[^*]+\*\*|https?:\/\/\S+)/g).map((trozo, i) => {
    if (/^\*\*[^*]+\*\*$/.test(trozo)) return <strong key={`${clave}-${i}`}>{trozo.slice(2, -2)}</strong>
    if (/^https?:\/\//.test(trozo)) return <a key={`${clave}-${i}`} href={trozo} target="_blank" rel="noopener noreferrer">{trozo.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)}{trozo.length > 60 ? '…' : ''}</a>
    return trozo
  })
}

export default function CuerpoArticulo({ texto, className = 'art-cuerpo' }) {
  return (
    <div className={className}>
      {bloquesDe(texto).map((b, i) => {
        if (b.tipo === 'img') return (
          <figure key={i} className="art-cuerpo__figura">
            <img src={b.url} alt={b.pie || ''} loading="lazy" />
            {b.pie && <figcaption>{b.pie}</figcaption>}
          </figure>
        )
        if (b.tipo === 'cita') return <blockquote key={i} className="art-cuerpo__cita">{enLinea(b.texto, i)}</blockquote>
        if (b.tipo === 'h2') return <h2 key={i} className="art-cuerpo__subtitulo">{enLinea(b.texto, i)}</h2>
        return <p key={i}>{enLinea(b.texto, i)}</p>
      })}
    </div>
  )
}
