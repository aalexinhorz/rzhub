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
