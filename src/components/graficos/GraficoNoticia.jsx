import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { cargarImagen, contextoGrafico, descargarVarios, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, TIPO_TITULAR, dibujarPortada, zonaFotoDe } from '../../lib/graficoPortada'
import { useFotoArrastrable } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoTitular, TipografiaTitular } from './TitularPortada'
import { useTipoTitular } from '../../lib/useTipoTitular'

// Plantilla "Noticia", con el aspecto de Portada: foto a toda página,
// titular (tipografía editable, *destacado* en caja), entradilla y fuente.
// Se puede rellenar con una noticia ya publicada en la web. El borrador (sin
// la foto) se guarda en el navegador.

const CLAVE_BORRADOR = 'redaccion_grafico_noticia'
const INICIAL = {
  formato: 'post', titular: '', entradilla: '', fuente: '', credito: '',
  destacado: 'caja', tipo: TIPO_TITULAR, flechas: false, velo: 100, ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}
const ALTO_STORIES = 1920
const altoDe = formato => (formato === 'stories' ? ALTO_STORIES : ALTO)

function leerBorrador() {
  try { return JSON.parse(localStorage.getItem(CLAVE_BORRADOR)) || null } catch { return null }
}

export default function GraficoNoticia({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => ({ ...INICIAL, ...leerBorrador() }))
  const [noticias, setNoticias] = useState([])
  const [aviso, setAviso] = useState('')
  const cambiar = cambios => setDatos(d => ({ ...d, ...cambios }))
  const alto = altoDe(datos.formato)
  const zona = useMemo(() => zonaFotoDe(alto), [alto])
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, ponerFoto, handlers, retoque } = useFotoArrastrable(zona, datos.ajusteFoto, setAjuste)
  const { tipo, cargadas } = useTipoTitular(datos.tipo)

  useEffect(() => {
    supabase.from('noticias').select('slug, titulo, excerpt, imagen_url, og_imagen').eq('publicada', true)
      .order('created_at', { ascending: false }).limit(40)
      .then(({ data }) => setNoticias(data || []))
  }, [])

  useEffect(() => {
    try { localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(datos)) } catch { /* privado */ }
  }, [datos])

  const para = formato => ({ ...datos, titulo: datos.titular, tipo, alto: altoDe(formato) })
  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarPortada(contextoGrafico(c), para(datos.formato), { logo, foto })
  }) // tras cada render: dibujar es barato
  void fuentesListas; void cargadas

  const rellenarCon = async slugNoticia => {
    const n = noticias.find(x => x.slug === slugNoticia)
    if (!n) return
    cambiar({ titular: n.titulo || '', entradilla: n.excerpt || '' })
    setAviso('')
    const url = n.imagen_url || n.og_imagen
    if (!url) return
    const img = await cargarImagen(url, { cors: true })
    if (img) ponerFoto(img)
    else setAviso('La foto de esa noticia no se puede usar aquí: súbela a mano.')
  }

  // Las dos a la vez: se dibuja cada formato en un canvas aparte con el
  // mismo texto y foto, y se descargan seguidas.
  const [bajandoDos, setBajandoDos] = useState(false)
  const descargarAmbas = async () => {
    setBajandoDos(true)
    const base = slug(datos.titular.replace(/[*_]/g, '')).slice(0, 40)
    const canvases = ['post', 'stories'].map(formato => {
      const c = document.createElement('canvas')
      c.width = ANCHO * ESCALA
      c.height = altoDe(formato) * ESCALA
      dibujarPortada(contextoGrafico(c), para(formato), { logo, foto })
      return c
    })
    await descargarVarios(canvases, [`rzhub-noticia-${base}.jpg`, `rzhub-noticia-stories-${base}.jpg`])
    setBajandoDos(false)
  }

  const empezarDeCero = () => {
    if (!window.confirm('¿Vaciar todos los campos?')) return
    setDatos(d => ({ ...INICIAL, formato: d.formato, tipo: d.tipo }))
  }

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={alto * ESCALA} className={`graficos-canvas${datos.formato === 'stories' ? ' graficos-canvas--stories' : ''}`} {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-noticia-${datos.formato === 'stories' ? 'stories-' : ''}${slug(datos.titular.replace(/[*_]/g, '')).slice(0, 40)}.jpg`} />
        <button type="button" className="rz-btn rz-btn--ghost graficos-ambas" onClick={descargarAmbas} disabled={bajandoDos}>
          {bajandoDos ? 'Descargando…' : '⬇ Descargar las dos (post + stories)'}
        </button>
      </div>

      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        {noticias.length > 0 && (
          <fieldset>
            <legend>Desde la web</legend>
            <label className="graficos-campo">
              Rellenar con una noticia publicada
              <select value="" onChange={e => rellenarCon(e.target.value)}>
                <option value="">Elige una noticia…</option>
                {noticias.map(n => <option key={n.slug} value={n.slug}>{n.titulo}</option>)}
              </select>
            </label>
            {aviso && <p className="graficos-nota graficos-nota--aviso">{aviso}</p>}
          </fieldset>
        )}

        <fieldset>
          <legend>Formato</legend>
          <div className="graficos-fila">
            <label className="graficos-check"><input type="radio" name="noticia-formato" checked={datos.formato !== 'stories'} onChange={() => cambiar({ formato: 'post', ajusteFoto: { zoom: 1, dx: 0, dy: 0 } })} /> Post (1080×1350)</label>
            <label className="graficos-check"><input type="radio" name="noticia-formato" checked={datos.formato === 'stories'} onChange={() => cambiar({ formato: 'stories', ajusteFoto: { zoom: 1, dx: 0, dy: 0 } })} /> Stories (1080×1920)</label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Texto</legend>
          <CampoTitular titulo={datos.titular} onTitulo={titular => cambiar({ titular })} destacado={datos.destacado} onDestacado={destacado => cambiar({ destacado })} filas={2} placeholder="¡Buenas noticias! *Jardí* vuelve con el grupo" />
          <label className="graficos-campo">
            Entradilla
            <textarea rows={3} value={datos.entradilla} onChange={e => cambiar({ entradilla: e.target.value })} />
          </label>
          <label className="graficos-campo">
            Fuente (opcional)
            <input value={datos.fuente} onChange={e => cambiar({ fuente: e.target.value })} placeholder="Heraldo de Aragón" />
          </label>
          <label className="graficos-check"><input type="checkbox" checked={!!datos.flechas} onChange={e => cambiar({ flechas: e.target.checked })} /> Flechitas (si va en carrusel)</label>
        </fieldset>
        <TipografiaTitular tipo={tipo} onChange={t => cambiar({ tipo: t })} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        {foto && (
          <label className="graficos-campo">
            Oscuro de abajo: {datos.velo ?? 100} %
            <input type="range" min="0" max="100" step="5" value={datos.velo ?? 100} onChange={e => cambiar({ velo: Number(e.target.value) })} />
          </label>
        )}

        <button type="button" className="graficos-reset" onClick={empezarDeCero}>Empezar de cero</button>
      </form>
    </div>
  )
}
