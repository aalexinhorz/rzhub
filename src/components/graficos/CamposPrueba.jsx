import { LIGAS_ESCUDOS } from '../../lib/escudos'
import { FUENTES, pesoValido } from '../../lib/fuentesEditables'
import { TEXTO_LIBRE } from '../../lib/textosLibres'
// Campos comunes de las plantillas de "Gráficos de prueba": el fondo
// (azul RZ Hub o negro) y la fuerza del velo.
export function CampoFondo({ datos, cambiar }) {
  return (
    <fieldset>
      <legend>Fondo</legend>
      <div className="graficos-fila">
        <label className="graficos-campo">
          Color del degradado
          <select value={datos.fondo || 'azul'} onChange={e => cambiar({ fondo: e.target.value })}>
            <option value="azul">Azul RZ Hub</option>
            <option value="negro">Negro (como la referencia)</option>
          </select>
        </label>
      </div>
      <label className="graficos-campo">
        Fuerza del degradado: {datos.velo ?? 100} %
        <input type="range" min="0" max="100" step="5" value={datos.velo ?? 100} onChange={e => cambiar({ velo: Number(e.target.value) })} />
      </label>
    </fieldset>
  )
}

// Equipos de Primera y Segunda (con escudo) en grupos, para los selectores y
// las listas de sugerencias. `sin`: los que ya salen en otro grupo.
export function OpcionesLigas({ sin = [], grupos = true }) {
  const fuera = new Set(sin)
  return LIGAS_ESCUDOS.map(({ liga, equipos }) => {
    const ops = equipos.filter(n => !fuera.has(n)).map(n => <option key={n} value={n}>{grupos ? n : undefined}</option>)
    return grupos ? <optgroup key={liga} label={liga}>{ops}</optgroup> : ops
  })
}

// Selector de equipo (por nombre) con los equipos de Gráficos y los de Primera y Segunda.
export function SelectEquipo({ etiqueta, valor, equipos, onChange }) {
  return (
    <label className="graficos-campo">
      {etiqueta}
      <select value={valor || ''} onChange={e => onChange(e.target.value)}>
        <option value="">Sin escudo</option>
        <optgroup label="Primera Federación">
          {equipos.filter(e => e.competicion !== 'Copa del Rey').map(e => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
        </optgroup>
        <OpcionesLigas />
        <optgroup label="Rivales de Copa">
          {equipos.filter(e => e.competicion === 'Copa del Rey').map(e => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
        </optgroup>
      </select>
    </label>
  )
}

// Casilla y foto del círculo con borde blanco (arriba a la derecha).
export function CampoCirculo({ datos, cambiar, fc }) {
  const ajuste = datos.ajusteCirculo || { zoom: 1, dx: 0, dy: 0 }
  const c = { cx: 822, cy: 330, r: 235, ...(datos.circuloPos || {}) }
  return (
    <fieldset>
      <legend>Foto en círculo</legend>
      <label className="graficos-check"><input type="checkbox" checked={!!datos.circulo} onChange={e => cambiar({ circulo: e.target.checked })} /> Poner una foto en un círculo con borde blanco (arriba a la derecha)</label>
      {datos.circulo && (
        <>
          <label className="graficos-archivo"><input type="file" accept="image/*" onChange={fc.elegirFoto} /><span>{fc.foto ? 'Cambiar foto del círculo' : 'Subir foto del círculo'}</span></label>
          {fc.foto && (
            <label className="graficos-campo">
              Zoom
              <input type="range" min="1" max="3" step="0.01" value={ajuste.zoom} onChange={e => cambiar({ ajusteCirculo: { ...ajuste, zoom: Number(e.target.value) } })} />
            </label>
          )}
          <label className="graficos-check"><input type="checkbox" checked={!!datos.moverCirculo} onChange={e => cambiar({ moverCirculo: e.target.checked })} /> Mover el círculo (al arrastrarlo, cambia de sitio)</label>
          <label className="graficos-campo">
            Tamaño del círculo: {c.r * 2} px
            <input type="range" min="200" max="700" step="10" value={c.r * 2} onChange={e => cambiar({ circuloPos: { ...(datos.circuloPos || {}), r: Number(e.target.value) / 2 } })} />
          </label>
          <div className="graficos-fila">
            <label className="graficos-campo">Horizontal<input type="range" min="0" max="1080" step="2" value={c.cx} onChange={e => cambiar({ circuloPos: { ...(datos.circuloPos || {}), cx: Number(e.target.value) } })} /></label>
            <label className="graficos-campo">Vertical<input type="range" min="0" max="1440" step="2" value={c.cy} onChange={e => cambiar({ circuloPos: { ...(datos.circuloPos || {}), cy: Number(e.target.value) } })} /></label>
          </div>
          <button type="button" className="graficos-volver" onClick={() => cambiar({ circuloPos: null })}>Volver al sitio de serie</button>
          <p className="graficos-nota">{datos.moverCirculo ? 'Arrastra el círculo para cambiarlo de sitio. Desmarca «Mover el círculo» para volver a encuadrar la foto de dentro.' : 'Arrastra la foto dentro del círculo para encuadrarla (fuera del círculo se mueve la foto de fondo).'}</p>
        </>
      )}
    </fieldset>
  )
}

// Textos libres encima del gráfico (se arrastran por el lienzo). Los emojis
// se escriben dentro del texto: en el Mac, Ctrl+Cmd+Espacio.
export function CampoTextosLibres({ textos = [], onChange }) {
  const cambiar = (i, c) => onChange(textos.map((t, j) => (j === i ? { ...t, ...c } : t)))
  const quitar = i => onChange(textos.filter((_, j) => j !== i))
  const anadir = () => onChange([...textos, { ...TEXTO_LIBRE, y: 360 + (textos.length % 6) * 90 }])
  return (
    <fieldset>
      <legend>Textos y emojis encima</legend>
      <p className="graficos-nota">Arrástralos por el gráfico para colocarlos donde quieras. Para un emoji, pulsa <b>Ctrl + Cmd + Espacio</b> mientras escribes (o la tecla 🌐/fn). Un texto puede ser solo un emoji, a tamaño grande.</p>
      {textos.map((t, i) => (
        <div key={i} className="graficos-texto-libre">
          <div className="graficos-fila">
            <label className="graficos-campo">Texto {i + 1}<textarea rows={2} value={t.texto} onChange={e => cambiar(i, { texto: e.target.value })} /></label>
            <label className="graficos-campo graficos-campo--valor">Color<input type="color" value={t.color} onChange={e => cambiar(i, { color: e.target.value })} /></label>
          </div>
          <div className="graficos-fila">
            <label className="graficos-campo">Fuente
              <select value={t.familia} onChange={e => cambiar(i, { familia: e.target.value, peso: pesoValido(e.target.value, t.peso) })}>
                {FUENTES.map(f => <option key={f.familia} value={f.familia}>{f.familia}</option>)}
              </select>
            </label>
            <label className="graficos-campo">Peso
              <select value={pesoValido(t.familia, t.peso)} onChange={e => cambiar(i, { peso: Number(e.target.value) })}>
                {FUENTES.find(f => f.familia === t.familia)?.pesos.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
          </div>
          <label className="graficos-campo">Tamaño: {t.tam} px<input type="range" min="20" max="400" value={t.tam} onChange={e => cambiar(i, { tam: Number(e.target.value) })} /></label>
          <label className="graficos-campo">Interlineado: {t.interlineado ?? 112} %<input type="range" min="50" max="180" value={t.interlineado ?? 112} onChange={e => cambiar(i, { interlineado: Number(e.target.value) })} /></label>
          <label className="graficos-campo">Espaciado entre letras: {t.espaciado || 0} px<input type="range" min="-20" max="40" step="0.5" value={t.espaciado || 0} onChange={e => cambiar(i, { espaciado: Number(e.target.value) })} /></label>
          <label className="graficos-campo">Giro: {t.giro || 0}°<input type="range" min="-45" max="45" value={t.giro || 0} onChange={e => cambiar(i, { giro: Number(e.target.value) })} /></label>
          <div className="graficos-fila">
            <label className="graficos-check"><input type="checkbox" checked={!!t.sombra} onChange={e => cambiar(i, { sombra: e.target.checked })} /> Sombra</label>
            <button type="button" className="graficos-volver" onClick={() => cambiar(i, { x: 540, y: 560 })}>Al centro</button>
            <button type="button" className="graficos-volver" onClick={() => quitar(i)}>Quitar</button>
          </div>
        </div>
      ))}
      <button type="button" className="graficos-volver" onClick={anadir}>+ Añadir texto o emoji</button>
    </fieldset>
  )
}
