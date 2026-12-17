import { FUENTES, NOMBRE_PESO, fuenteDe, pesoValido } from '../../lib/fuentesEditables'

// Panel de tipografía (como en Figma o Photoshop) para un texto de la
// plantilla. `valor` es { familia, peso, tamano (0 = automático),
// interlineado (%), espaciado (px), mayusculas, cursiva, color, colorDestacado }.
// Al cambiar de fuente, el tamaño vuelve a automático (cada fuente tiene un ancho
// distinto: con el mismo tamaño, Humane se quedaría pequeña).
export default function EditorFuente({ titulo = 'Tipografía', valor, porDefecto, onChange, maxTamano = 220 }) {
  const f = fuenteDe(valor.familia)
  const cambiar = c => onChange({ ...valor, ...c })
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <div className="graficos-fila">
        <label className="graficos-campo">
          Fuente
          <select value={f.familia} onChange={e => cambiar({ familia: e.target.value, peso: pesoValido(e.target.value, valor.peso), tamano: 0 })}>
            {FUENTES.map(x => <option key={x.familia} value={x.familia}>{x.familia}</option>)}
          </select>
        </label>
        <label className="graficos-campo">
          Peso
          <select value={pesoValido(f.familia, valor.peso)} onChange={e => cambiar({ peso: Number(e.target.value) })}>
            {f.pesos.map(p => <option key={p} value={p}>{NOMBRE_PESO[p]} ({p})</option>)}
          </select>
        </label>
      </div>
      {valor.pesoAlt !== undefined && (
        <label className="graficos-campo">
          Peso alternativo (lo que va entre _barras bajas_)
          <select value={pesoValido(f.familia, valor.pesoAlt)} onChange={e => cambiar({ pesoAlt: Number(e.target.value) })}>
            {f.pesos.map(p => <option key={p} value={p}>{NOMBRE_PESO[p]} ({p})</option>)}
          </select>
        </label>
      )}
      <label className="graficos-campo">
        Tamaño: {valor.tamano ? `${valor.tamano} px` : 'automático (lo más grande que quepa)'}
        <input type="range" min="0" max={maxTamano} step="2" value={valor.tamano || 0} onChange={e => cambiar({ tamano: Number(e.target.value) })} />
      </label>
      <label className="graficos-campo">
        Interlineado: {valor.interlineado} %
        <input type="range" min="70" max="160" step="1" value={valor.interlineado} onChange={e => cambiar({ interlineado: Number(e.target.value) })} />
      </label>
      <label className="graficos-campo">
        Espaciado entre letras: {valor.espaciado} px
        <input type="range" min="-10" max="30" step="0.5" value={valor.espaciado} onChange={e => cambiar({ espaciado: Number(e.target.value) })} />
      </label>
      <div className="graficos-fila">
        <label className="graficos-check"><input type="checkbox" checked={valor.mayusculas} onChange={e => cambiar({ mayusculas: e.target.checked })} /> Mayúsculas</label>
        <label className="graficos-check" title={f.cursiva ? '' : 'Esta fuente no tiene cursiva'}>
          <input type="checkbox" disabled={!f.cursiva} checked={!!valor.cursiva && f.cursiva} onChange={e => cambiar({ cursiva: e.target.checked })} /> Cursiva
        </label>
      </div>
      <div className="graficos-fila">
        <label className="graficos-campo">Color<input type="color" value={valor.color} onChange={e => cambiar({ color: e.target.value })} /></label>
        <label className="graficos-campo">Color destacado (*asteriscos*)<input type="color" value={valor.colorDestacado} onChange={e => cambiar({ colorDestacado: e.target.value })} /></label>
        {valor.colorCaja !== undefined && <label className="graficos-campo">Letra dentro de la caja<input type="color" value={valor.colorCaja} onChange={e => cambiar({ colorCaja: e.target.value })} /></label>}
      </div>
      {porDefecto && <button type="button" className="graficos-volver" onClick={() => onChange({ ...porDefecto })}>Volver a la tipografía de serie</button>}
    </fieldset>
  )
}
