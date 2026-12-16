import { useEffect, useMemo, useRef, useState } from 'react'
import { contextoGrafico, ESCALA } from '../../lib/graficosComun'
import { ANCHO, altoDe, dibujarGraficoUnete, zonaFotoDe } from '../../lib/graficoUnete'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'

// Plantilla "Únete al equipo": para animar a colaborar con RZ Hub y mandar
// a rzhub.es/unete. Foto de fondo opcional (con velo de opacidad
// regulable); todos los textos se pueden cambiar.
const INICIAL = {
  pastilla: 'Se buscan zaragocistas',
  titulo: 'Únete al\n*equipo*',
  texto: 'RZ Hub lo hacemos aficionados del Real Zaragoza. ¿Te animas a echar una mano?',
  boton: 'Apúntate en rzhub.es/unete',
  pie: 'Déjanos tu Instagram, X, correo o teléfono y te escribimos',
  credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 }, velo: 75,
  formato: 'post', llamada: 'Apúntate aquí',
}

export default function GraficoUnete({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_unete', INICIAL))
  useGuardarLocal('redaccion_grafico_unete', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const formato = datos.formato || 'post'
  const zona = useMemo(() => zonaFotoDe(formato), [formato])
  const { foto, elegirFoto, handlers, retoque } = useFotoArrastrable(zona, datos.ajusteFoto || INICIAL.ajusteFoto, setAjuste)

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarGraficoUnete(contextoGrafico(c), datos, { logo, foto })
  }, [datos, logo, foto, fuentesListas])

  const campo = (clave, etiqueta, filas) => (
    <label className="graficos-campo">
      {etiqueta}
      {filas ? <textarea rows={filas} value={datos[clave]} onChange={e => cambiar({ [clave]: e.target.value })} />
        : <input value={datos[clave]} onChange={e => cambiar({ [clave]: e.target.value })} />}
    </label>
  )

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={altoDe(formato) * ESCALA} className={`graficos-canvas${formato === 'story' ? ' graficos-canvas--stories' : ''}`} {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-unete${formato === 'story' ? '-historia' : ''}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Formato</legend>
          <label className="graficos-campo">
            Formato
            <select value={formato} onChange={e => cambiar({ formato: e.target.value })}>
              <option value="post">Publicación (4:5)</option>
              <option value="story">Historia (9:16), con hueco para el enlace</option>
            </select>
          </label>
          {formato === 'story' && <p className="graficos-nota">Abajo queda libre para el sticker de enlace de Instagram (pon rzhub.es/unete), justo debajo de la flecha.</p>}
        </fieldset>
        <fieldset>
          <legend>Textos</legend>
          {campo('pastilla', 'Pastilla')}
          {campo('titulo', 'Título (una línea por renglón)', 2)}
          {campo('texto', 'Frase', 3)}
          {formato === 'story' ? campo('llamada', 'Encima de la flecha') : campo('boton', 'Botón')}
          {campo('pie', 'Pie')}
          <p className="graficos-nota">En el título, lo que pongas entre *asteriscos* sale en amarillo. Si borras un campo, no sale.</p>
          <button type="button" className="graficos-volver" onClick={() => setDatos(d => ({ ...INICIAL, credito: d.credito, ajusteFoto: d.ajusteFoto, velo: d.velo, formato: d.formato }))}>Volver a los textos de serie</button>
        </fieldset>
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto || INICIAL.ajusteFoto} setAjuste={setAjuste} credito={datos.credito || ''} onCredito={credito => cambiar({ credito })} />
        {foto && (
          <label className="graficos-campo">
            Opacidad del velo azul: {datos.velo ?? 75} %
            <input type="range" min="0" max="100" step="5" value={datos.velo ?? 75} onChange={e => cambiar({ velo: Number(e.target.value) })} />
          </label>
        )}
        <p className="graficos-nota">La foto es opcional: va de fondo con un velo azul por encima para que se lean los textos. Arrástrala para encuadrarla; con la opacidad decides cuánto se ve.</p>
      </form>
    </div>
  )
}
