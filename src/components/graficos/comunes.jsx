import { useState } from 'react'
import { useJugadores } from '../../lib/graficosHooks'
import { AJUSTES_RETOQUE, COLORES_MEZCLA, PROPIEDADES_MEZCLA, esNeutro } from '../../lib/retoqueFoto'

// Campos de formulario compartidos por las plantillas de /redaccion-graficos.

// Ajustes tipo Camera Raw de la foto subida. Doble clic en un deslizador lo
// devuelve a 0; "Ver original" (mantener pulsado) enseña la foto sin tocar.
// Mezcla de colores, como en Lightroom: eliges un color (los 8 círculos) y
// mueves su tono, saturación y luminancia. Un puntito marca los tocados.
function MezclaColores({ valores, cambiar }) {
  const [sel, setSel] = useState('rojo')
  const c = COLORES_MEZCLA.find(x => x.id === sel)
  const tocado = id => PROPIEDADES_MEZCLA.some(([p]) => valores[`mezcla_${id}_${p}`])
  const pista = p => {
    if (p === 'h') return `linear-gradient(90deg, hsl(${c.tono - 30} 80% 50%), hsl(${c.tono} 80% 50%), hsl(${c.tono + 30} 80% 50%))`
    if (p === 's') return `linear-gradient(90deg, hsl(${c.tono} 0% 50%), hsl(${c.tono} 95% 50%))`
    return `linear-gradient(90deg, hsl(${c.tono} 70% 15%), hsl(${c.tono} 70% 50%), hsl(${c.tono} 70% 85%))`
  }
  return (
    <div className="graficos-retoque-grupo">
      <span className="graficos-retoque-titulo">Mezcla de colores</span>
      <div className="graficos-mezcla-colores" role="radiogroup" aria-label="Color">
        {COLORES_MEZCLA.map(x => (
          <button key={x.id} type="button" role="radio" aria-checked={sel === x.id} title={x.nombre}
            className={`graficos-mezcla-color${sel === x.id ? ' is-activo' : ''}${tocado(x.id) ? ' is-tocado' : ''}`}
            style={{ background: x.muestra }} onClick={() => setSel(x.id)} />
        ))}
      </div>
      {PROPIEDADES_MEZCLA.map(([p, nombre]) => {
        const clave = `mezcla_${c.id}_${p}`
        const v = valores[clave] || 0
        return (
          <label key={clave} className="graficos-retoque-fila" onDoubleClick={() => cambiar(clave, 0)} title="Doble clic: volver a 0">
            <span>{nombre}</span>
            <input type="range" min={-100} max={100} step={1} value={v} style={{ '--pista': pista(p) }} className="graficos-mezcla-barra" onChange={e => cambiar(clave, Number(e.target.value))} />
            <output>{v > 0 ? '+' : ''}{v}</output>
          </label>
        )
      })}
      <p className="graficos-mezcla-nota">{c.nombre}: {PROPIEDADES_MEZCLA.map(([p, n]) => `${n.toLowerCase()} ${valores[`mezcla_${c.id}_${p}`] || 0}`).join(' · ')}</p>
    </div>
  )
}

function Retoque({ retoque }) {
  const { valores, cambiar, restablecer, setVerOriginal } = retoque
  const tocado = !esNeutro(valores)
  const soltar = () => setVerOriginal(false)
  return (
    <details className="graficos-retoque" open={tocado || undefined}>
      <summary>Retocar foto{tocado ? ' · con ajustes' : ''}</summary>
      {AJUSTES_RETOQUE.map(({ grupo, ajustes }) => (
        <div key={grupo} className="graficos-retoque-grupo">
          <span className="graficos-retoque-titulo">{grupo}</span>
          {ajustes.map(({ clave, nombre, min = -100, max = 100, paso = 1 }) => {
            const v = valores[clave]
            return (
              <label key={clave} className={`graficos-retoque-fila graficos-retoque-fila--${clave}`} onDoubleClick={() => cambiar(clave, 0)} title="Doble clic: volver a 0">
                <span>{nombre}</span>
                <input type="range" min={min} max={max} step={paso} value={v} onChange={e => cambiar(clave, Number(e.target.value))} />
                <output>{v > 0 ? '+' : ''}{paso < 1 ? v.toFixed(2) : v}</output>
              </label>
            )
          })}
        </div>
      ))}
      <MezclaColores valores={valores} cambiar={cambiar} />
      <div className="graficos-retoque-acciones">
        <button type="button" className="graficos-mini-boton" disabled={!tocado}
          onPointerDown={() => setVerOriginal(true)} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}>
          Ver original
        </button>
        <button type="button" className="graficos-mini-boton" disabled={!tocado} onClick={restablecer}>Restablecer</button>
      </div>
    </details>
  )
}

export function CampoFoto({ foto, retoque, elegirFoto, ajuste, setAjuste, credito, onCredito, titulo = 'Foto' }) {
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <label className="graficos-archivo">
        <input type="file" accept="image/*" onChange={elegirFoto} />
        <span>{foto ? 'Cambiar foto' : 'Subir foto'}</span>
      </label>
      {foto && (
        <label className="graficos-campo">
          Zoom
          <input type="range" min="1" max="3" step="0.01" value={ajuste.zoom} onChange={e => setAjuste({ ...ajuste, zoom: Number(e.target.value) })} />
        </label>
      )}
      {foto && retoque && <Retoque retoque={retoque} />}
      {onCredito && (
        <label className="graficos-campo">
          Crédito de la foto
          <input value={credito} onChange={e => onCredito(e.target.value)} placeholder="Foto: Nombre Apellido" />
        </label>
      )}
    </fieldset>
  )
}

// Foto a la izquierda (por defecto) o a la derecha (plantillas de lista).
// Al cambiar de lado se recoloca la foto en el centro.
export function CampoDisposicion({ datos, cambiar }) {
  return (
    <fieldset>
      <legend>Disposición</legend>
      <label className="graficos-campo">
        Foto
        <select value={datos.fotoDerecha ? 'derecha' : 'izquierda'} onChange={e => cambiar({ fotoDerecha: e.target.value === 'derecha', ajusteFoto: { zoom: datos.ajusteFoto.zoom, dx: 0, dy: 0 } })}>
          <option value="izquierda">A la izquierda (datos a la derecha)</option>
          <option value="derecha">A la derecha (datos a la izquierda)</option>
        </select>
      </label>
    </fieldset>
  )
}

export function CamposTexto({ datos, cambiar, conTitulo = true, ayudaExplicacion }) {
  return (
    <fieldset>
      <legend>Texto</legend>
      {conTitulo && (
        <label className="graficos-campo">
          Título
          <input value={datos.titulo} onChange={e => cambiar({ titulo: e.target.value })} />
        </label>
      )}
      <label className="graficos-campo">
        Subtítulo
        <input value={datos.subtitulo} onChange={e => cambiar({ subtitulo: e.target.value })} />
      </label>
      <label className="graficos-campo">
        Explicación (abajo)
        <textarea rows={2} value={datos.explicacion} onChange={e => cambiar({ explicacion: e.target.value })} placeholder={ayudaExplicacion} />
      </label>
    </fieldset>
  )
}

// Equipo + jugador de la base de datos (rellena el nombre); el nombre se
// puede cambiar a mano.
export function SelectorJugador({ valor, onChange, equipos, etiqueta = 'Jugador', fotoManual, onFoto, onQuitarFoto }) {
  const jugadores = useJugadores(valor.equipoId)
  return (
    <div className="graficos-fila graficos-fila--jugador">
      <label className="graficos-campo">
        Equipo
        <select value={valor.equipoId || ''} onChange={e => onChange({ equipoId: e.target.value, jugadorId: '', nombre: '' })}>
          <option value="">—</option>
          {equipos.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
      </label>
      <label className="graficos-campo">
        {etiqueta}
        <select
          value={valor.jugadorId || ''} disabled={!jugadores}
          onChange={e => { const j = jugadores.find(x => x.id === e.target.value); onChange({ jugadorId: e.target.value, nombre: j?.corto || '' }) }}
        >
          <option value="">—</option>
          {(jugadores || []).map(j => <option key={j.id} value={j.id}>{j.nombre}</option>)}
        </select>
      </label>
      <label className="graficos-campo">
        Nombre en la tarjeta
        <input value={valor.nombre || ''} onChange={e => onChange({ nombre: e.target.value })} />
      </label>
      {onFoto && (
        <span className="graficos-foto-jugador">
          <label className="graficos-mini-boton">
            <input type="file" accept="image/*" onChange={e => onFoto(e.target.files?.[0])} />
            {fotoManual ? 'Cambiar foto' : 'Subir foto'}
          </label>
          {fotoManual && <button type="button" className="graficos-mini-boton" onClick={onQuitarFoto}>Quitar</button>}
        </span>
      )}
    </div>
  )
}

