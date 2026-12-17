import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../hooks/useAuth'
import { cargarImagen, contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, TIPO_CITA, ZONA_FOTO, dibujarCita } from '../../lib/graficoCita'
import { useTipoTitular } from '../../lib/useTipoTitular'
import EditorFuente from './EditorFuente'
import { CampoTitular } from './TitularPortada'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoFondo } from './CamposPrueba'

// Plantilla "Cita" (de prueba): foto, insignia de comillas, la frase y el
// autor. Se puede rellenar con una noticia de la web (como Noticia): si el
// titular es «Autor: "frase"», se separan solos.
const INICIAL = {
  frase: '¿Qué tenemos distinto a los demás? *La afición.*',
  autor: 'Nombre del entrenador', fuente: 'Rueda de prensa',
  tipo: TIPO_CITA, fondo: 'azul', velo: 100, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

// "🗣️ Ibai: “Frase…”" o "📹 Diego González, tras el partido: “Frase…”"
// -> { autor, fuente, frase }. Sin emojis delante; si la cita es muy larga,
// se queda con sus primeras frases (hasta ~150 letras).
const COMILLAS = /[«"“]([^»"”]+)[»"”]?/
function separarCita(titulo) {
  const t = String(titulo || '').replace(/^[^\p{L}«"“¿¡]+/u, '').trim()
  const m = t.match(COMILLAS)
  if (!m) return { frase: t, autor: '', fuente: '' }
  let frase = m[1].trim().replace(/#RealZaragoza\b/g, 'Real Zaragoza').replace(/#(\p{L})/gu, '$1')
  if (frase.length > 150) {
    const frases = frase.match(/[^.!?]+[.!?]+/g) || [frase]
    let corta = ''
    for (const f of frases) { if (corta && (corta + f).length > 150) break; corta += f }
    frase = corta.trim()
  }
  const antes = t.slice(0, m.index).replace(/[:\s]+$/, '').trim()
  if (!antes) return { frase, autor: '', fuente: '' }
  const [quien, ...resto] = antes.split(',')
  const palabras = quien.trim().split(/\s+/)
  // "Ander cuenta en @partidazocope que…" -> solo los nombres con mayúscula del principio.
  const largo = palabras.length > 4
  const autor = largo ? palabras.slice(0, palabras.findIndex(p => !/^\p{Lu}/u.test(p)) || 1).join(' ') : quien.trim()
  const fuente = largo ? '' : resto.join(',').trim()
  return { autor, frase, fuente: fuente ? fuente[0].toUpperCase() + fuente.slice(1) : '' }
}

export default function GraficoCita({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_cita', INICIAL))
  useGuardarLocal('redaccion_grafico_cita', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, ponerFoto, handlers, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const { tipo, cargadas } = useTipoTitular(datos.tipo, TIPO_CITA)
  const [noticias, setNoticias] = useState([])
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    supabase.from('noticias').select('slug, titulo, excerpt, imagen_url, og_imagen').eq('publicada', true)
      .order('created_at', { ascending: false }).limit(40)
      .then(({ data }) => setNoticias(data || []))
  }, [])

  const rellenarCon = async slugNoticia => {
    const n = noticias.find(x => x.slug === slugNoticia)
    if (!n) return
    cambiar(separarCita(n.titulo))
    setAviso('')
    const url = n.imagen_url || n.og_imagen
    if (!url) return
    const img = await cargarImagen(url, { cors: true })
    if (img) ponerFoto(img)
    else setAviso('La foto de esa noticia no se puede usar aquí: súbela a mano.')
  }

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarCita(contextoGrafico(c), { ...datos, tipo }, { logo, foto })
  }) // tras cada render: dibujar es barato
  void fuentesListas; void cargadas

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-cita-${slug(datos.autor || 'frase')}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        {noticias.length > 0 && (
          <fieldset>
            <legend>Desde la web</legend>
            <label className="graficos-campo">
              Rellenar con una noticia publicada
              <select value="" onChange={e => rellenarCon(e.target.value)}>
                <option value="">Elige una noticia…</option>
                {noticias.map(n => <option key={n.slug} value={n.slug}>{COMILLAS.test(n.titulo || '') ? '💬 ' : ''}{(n.titulo || '').slice(0, 110)}</option>)}
              </select>
            </label>
            <p className="graficos-nota">Las que llevan 💬 tienen cita. Pone la foto de la noticia y separa el autor, de dónde sale y la frase (si es muy larga, solo sus primeras frases). Retócalos a tu gusto.</p>
            {aviso && <p className="graficos-nota graficos-nota--aviso">{aviso}</p>}
          </fieldset>
        )}
        <fieldset>
          <legend>Cita</legend>
          <CampoTitular etiqueta="Frase" titulo={datos.frase} onTitulo={frase => cambiar({ frase })} />
          <p className="graficos-nota">Lo destacado sale con el color destacado (amarillo de serie). Con tamaño automático se reparte solo en hasta 4 líneas.</p>
          <label className="graficos-campo">Autor (en amarillo)<input value={datos.autor} onChange={e => cambiar({ autor: e.target.value })} /></label>
          <label className="graficos-campo">De dónde sale (debajo)<input value={datos.fuente} onChange={e => cambiar({ fuente: e.target.value })} /></label>
        </fieldset>
        <EditorFuente titulo="Tipografía de la frase" valor={tipo} porDefecto={TIPO_CITA} onChange={t => cambiar({ tipo: t })} />
        <CampoFondo datos={datos} cambiar={cambiar} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
      </form>
    </div>
  )
}
