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

// Selector de equipo (por nombre) con los equipos de Gráficos.
export function SelectEquipo({ etiqueta, valor, equipos, onChange }) {
  return (
    <label className="graficos-campo">
      {etiqueta}
      <select value={valor || ''} onChange={e => onChange(e.target.value)}>
        <option value="">Sin escudo</option>
        {equipos.map(e => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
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
