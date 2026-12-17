import { useRef } from 'react'
import { TIPO_TITULAR } from '../../lib/graficoPortada'
import EditorFuente from './EditorFuente'

// Lo común de las plantillas con el aspecto de Portada (Portada, Noticia y
// la portada del Carrusel): la tipografía del titular (con sus fuentes
// cargadas) y el campo del titular con los botones de marcar.

// Campo del titular con "Peso alternativo" (_barras bajas_) y "Destacar"
// (*asteriscos*) para lo seleccionado, y cómo sale lo destacado.
export function CampoTitular({ etiqueta = 'Titular', titulo, onTitulo, destacado, onDestacado, filas = 3, placeholder }) {
  // Sin onDestacado (p. ej. Cita), lo destacado solo cambia de color: no hay selector de caja.
  const ref = useRef(null)
  const marcar = m => {
    const el = ref.current
    if (!el) return
    const t = titulo || ''
    let a = el.selectionStart, b = el.selectionEnd
    if (a === b) return
    let nuevo
    if (t[a - 1] === m && t[b] === m) { nuevo = t.slice(0, a - 1) + t.slice(a, b) + t.slice(b + 1); a -= 1; b -= 1 }
    else if (t[a] === m && t[b - 1] === m && b - a > 1) { nuevo = t.slice(0, a) + t.slice(a + 1, b - 1) + t.slice(b); b -= 2 }
    else { nuevo = t.slice(0, a) + m + t.slice(a, b) + m + t.slice(b); a += 1; b += 1 }
    onTitulo(nuevo)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a, b) })
  }
  return (
    <>
      <label className="graficos-campo">{etiqueta}<textarea ref={ref} rows={filas} value={titulo} placeholder={placeholder} onChange={e => onTitulo(e.target.value)} /></label>
      <div className="graficos-fila">
        <button type="button" className="graficos-volver" onClick={() => marcar('_')}>Peso alternativo a lo seleccionado</button>
        <button type="button" className="graficos-volver" onClick={() => marcar('*')}>Destacar lo seleccionado</button>
      </div>
      <p className="graficos-nota">Selecciona un trozo del titular y pulsa un botón: «Peso alternativo» lo pone entre _barras bajas_ (sale con el peso alternativo de «Tipografía del titular», por ejemplo Light) y «Destacar» entre *asteriscos*. Si lo seleccionado ya lo tenía, se lo quita.</p>
      {onDestacado && <label className="graficos-campo">
        Lo que va entre *asteriscos*
        <select value={destacado === 'color' ? 'color' : 'caja'} onChange={e => onDestacado(e.target.value)}>
          <option value="caja">En una caja (azul con letra amarilla de serie)</option>
          <option value="color">Solo con el color destacado</option>
        </select>
      </label>}
    </>
  )
}

export function TipografiaTitular({ tipo, onChange }) {
  return <EditorFuente titulo="Tipografía del titular" valor={tipo} porDefecto={TIPO_TITULAR} onChange={onChange} maxTamano={400} />
}
