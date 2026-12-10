// Se ejecuta después de `vite build` (ver "build" en package.json).
//
// La web es una SPA: sin esto, todas las URLs sirven el mismo index.html y
// quien no ejecuta JavaScript (WhatsApp, X, Telegram, Facebook, Discord…)
// ve el título y la imagen de la home en cualquier enlace. Aquí se escribe
// dist/<ruta>/index.html con el título, descripción, canonical e imagen de
// cada página, y el sitemap completo. Vercel sirve antes un fichero real que
// el rewrite a "/", así que no hace falta tocar vercel.json.
//
// Los textos de las páginas fijas se leen del propio <SEO .../> de cada
// página (src/pages/*.jsx) para no duplicarlos; los de las dinámicas
// replican lo que pone cada página al cargar sus datos.

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { seoPorra, PORRA_OG_IMAGE } from '../src/lib/seoPorra.js'
import { seoRival, balanceRival, fraseHistorial } from '../src/lib/rivalSeo.js'
import { slugPartido, seoPartido, seoProximoPartido, eventoPartido } from '../src/lib/partidoSeo.js'
import { proximoDeLista } from '../src/lib/reglasPartido.js'
import { calcularClasificacion } from '../src/lib/clasificacion.js'
import { EQUIPOS_OTROS, htmlCantera, rutaCantera, seoCantera } from '../src/lib/otrosEquiposDatos.js'
import { seoCalendario, htmlCalendario, htmlProximoPartido, seoDondeVer, preguntasProximoPartido, seoClasificacion, htmlClasificacion, jornadaJugada, seoPrediccion, htmlPrediccion, faqPrediccion, migas } from '../src/lib/seoPaginas.js'
import { calcularVentana, seoNotasPartido, nombresNotas, rankingTemporada, formatoNota, SEO_NOTAS_INDEX } from '../src/lib/notasSeo.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const SITE_URL = 'https://www.rzhub.es'
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`
// Clave IndexNow: el fichero public/<clave>.txt demuestra a Bing & cía que el
// sitio es nuestro. Si se cambia, renombrar también ese fichero.
const INDEXNOW_KEY = 'e3e666e445dfefca211f8014c25ae106'
const HOY = new Date().toISOString().slice(0, 10)

const env = loadEnv('production', ROOT, '')
const SUPABASE_URL = env.VITE_SUPABASE_URL
const SUPABASE_KEY = env.VITE_SUPABASE_KEY

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// ---------- páginas fijas: props literales de <SEO> ----------

function propLiteral(bloque, nombre) {
  const m = bloque.match(new RegExp(`\\b${nombre}=(?:"([^"]*)"|\\{\`([^\`$]*)\`\\})`))
  return m ? (m[1] ?? m[2]) : null
}

function rutasFijas() {
  // Solo rutas que existen de verdad en App.jsx (hay páginas con <SEO> sin ruta).
  const app = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8')
  const rutasApp = new Set([...app.matchAll(/<Route path="([^"]+)"/g)].map(m => m[1]))
  const dir = join(ROOT, 'src/pages')
  const rutas = []
  for (const f of readdirSync(dir).filter(f => f.endsWith('.jsx'))) {
    const src = readFileSync(join(dir, f), 'utf8')
    const ini = src.indexOf('<SEO')
    if (ini < 0) continue
    const bloque = src.slice(ini, src.indexOf('/>', ini))
    if (/\bnoindex\b/.test(bloque)) continue
    const path = propLiteral(bloque, 'path')
    const title = propLiteral(bloque, 'title')
    if (path == null || !title || path.includes(':') || !rutasApp.has(path)) continue
    rutas.push({
      path,
      title,
      description: propLiteral(bloque, 'description'),
      keywords: propLiteral(bloque, 'keywords'),
    })
  }
  return rutas
}

// ---------- páginas dinámicas: Supabase ----------

async function consulta(tabla, query) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${tabla}?${query}`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  })
  if (!res.ok) throw new Error(`${tabla}: HTTP ${res.status}`)
  return res.json()
}

async function rpc(funcion) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${funcion}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: '{}',
  })
  if (!res.ok) throw new Error(`rpc ${funcion}: HTTP ${res.status}`)
  return res.json()
}

// ---------- Fichas de rival: contenido estático ----------
function htmlRival(r, enf, plant, h1) {
  const b = balanceRival(enf)
  const fila = m => {
    const res = m.sede === 'local' ? `Real Zaragoza ${m.goles_zaragoza}-${m.goles_rival} ${r.nombre}` : `${r.nombre} ${m.goles_rival}-${m.goles_zaragoza} Real Zaragoza`
    return `<li>${esc(m.fecha)} · ${esc(m.competicion || '')}${m.jornada ? ` (${esc(m.jornada)})` : ''}: ${esc(res)}${m.goleadores_zaragoza ? ` — goles del Real Zaragoza: ${esc(m.goleadores_zaragoza)}` : ''}</li>`
  }
  const porPos = {}
  for (const j of plant) (porPos[j.posicion || 'Otros'] ||= []).push(j.nombre)
  return `<main><h1>${esc(h1)}</h1>
${r.historia ? `<p>${esc(r.historia)}</p>` : ''}
${r.estadio || r.fundacion ? `<p>${r.estadio ? `Estadio: ${esc(r.estadio)}.` : ''} ${r.fundacion ? `Fundación: ${r.fundacion}.` : ''}</p>` : ''}
${b.pj ? `<h2>Historial Real Zaragoza - ${esc(r.nombre)}</h2><p>${esc(fraseHistorial(r.nombre, enf))}</p><h3>Últimos enfrentamientos</h3><ul>${enf.slice(0, 20).map(fila).join('')}</ul>` : ''}
${plant.length ? `<h2>Plantilla del ${esc(r.nombre)}</h2>${Object.entries(porPos).map(([pos, ns]) => `<h3>${esc(pos)}</h3><p>${ns.map(esc).join(', ')}</p>`).join('')}` : ''}
<p><a href="/rivales">Todos los rivales del Real Zaragoza</a> · <a href="/calendario">Calendario</a> · <a href="/porra">La Porra</a></p></main>`
}

// ---------- Las Notas: contenido estático ----------
// Además de las etiquetas del <head>, las páginas de notas llevan dentro de
// <div id="root"> el mismo texto que pinta React (H1, introducción, el uno
// a uno o la convocatoria y enlaces), para que Google lo lea sin ejecutar
// JavaScript. React lo sustituye al arrancar (createRoot vacía el root).
// Las medias solo aparecen con la votación cerrada (public.notas_cerradas).

const ESTILO_ESTATICO = 'max-width:860px;margin:0 auto;padding:96px 16px 48px;line-height:1.55'

function htmlNotasPartido(p, seo, filas, slugVestuario) {
  const lista = filas.map(f => `<li><a href="/jugador/${f.id}">${esc(f.nombre)}</a>${f.media != null ? ` — ${formatoNota(f.media)} (${f.votos} votos)` : ''}</li>`).join('')
  const conNotas = filas.some(f => f.media != null)
  return `<main data-seo-static-body style="${ESTILO_ESTATICO}">
<p>Las Notas · Real Zaragoza · Temporada 26/27</p>
<h1>${esc(seo.h1)}</h1>
<p>${esc(seo.intro)}</p>
<h2>${conNotas ? 'El uno a uno de la afición' : 'Jugadores del Real Zaragoza para puntuar'}</h2>
<ol>${lista}</ol>
<p><a href="/partido/${esc(slugVestuario)}">Vestuario Blanquillo: ${esc(nombresNotas(p).partido)}</a> · <a href="/notas">Todas las notas del Real Zaragoza</a> · <a href="/porra">La Porra</a></p>
</main>`
}

function htmlNotasIndex(partidos, ranking) {
  const rank = ranking.map(j => `<li><a href="/jugador/${j.player_id}">${esc(j.nombre)}</a> — ${formatoNota(j.media)} de media en ${j.partidos} partidos</li>`).join('')
  const lista = partidos.map(p => `<li><a href="/notas/${esc(p.partido_id)}">Notas: ${esc(nombresNotas(p).partido)}</a> (${esc(p.competicion || '')}, ${esc(fechaLarga(p.fecha))})</li>`).join('')
  return `<main data-seo-static-body style="${ESTILO_ESTATICO}">
<p>Las Notas · Real Zaragoza · Temporada 26/27</p>
<h1>${esc(SEO_NOTAS_INDEX.h1)}</h1>
<p>${esc(SEO_NOTAS_INDEX.intro)}</p>
${rank ? `<h2>Los mejor valorados de la temporada</h2><ol>${rank}</ol>` : ''}
<h2>Notas por partido</h2>
<ul>${lista}</ul>
</main>`
}

// Datos de Las Notas para el prerender: rutas por partido y el extra de /notas.
async function datosNotas(partidos) {
  const cerradas = await rpc('notas_cerradas')
  const ids = [...new Set(partidos.flatMap(p => p.convocatoria || []))]
  const jugadores = ids.length ? await consulta('players', `select=id,name&id=in.(${ids.join(',')})`) : []
  const nombre = new Map(jugadores.map(j => [Number(j.id), j.name]))
  const porFecha = [...partidos].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))

  const rutas = []
  for (const p of partidos) {
    const siguiente = porFecha[porFecha.findIndex(x => x.partido_id === p.partido_id) + 1] || null
    const { abierta, cierre, estado } = calcularVentana(p, siguiente)
    if (estado === 'futuro') continue
    const medias = cerradas.filter(f => f.partido_id === p.partido_id)
      .sort((a, b) => b.media - a.media || b.votos - a.votos)
    const cerrada = !abierta && medias.length > 0
    const seo = seoNotasPartido(p, {
      ranking: cerrada ? medias.map(f => ({ nombre: f.nombre, media: Number(f.media) })) : [],
      votantes: medias[0]?.votantes || 0,
      abierta, cierre,
      convocados: (p.convocatoria || []).length,
    })
    const filas = cerrada
      ? medias.map(f => ({ id: f.player_id, nombre: f.nombre, media: Number(f.media), votos: f.votos }))
      : (p.convocatoria || []).filter(id => nombre.has(Number(id))).map(id => ({ id, nombre: nombre.get(Number(id)) }))
    const slugVestuario = slugPartido({ rival: p.rival, fecha: p.fecha, sede: p.local ? 'local' : 'visitante', competicion: /copa/i.test(p.competicion || '') ? p.competicion : null })
    const url = `${SITE_URL}/notas/${p.partido_id}`
    rutas.push({
      path: `/notas/${p.partido_id}`,
      title: seo.title,
      description: seo.description,
      keywords: `notas Real Zaragoza ${p.rival}, uno a uno Real Zaragoza ${p.rival}, puntuaciones jugadores Real Zaragoza, notas jugadores Real Zaragoza hoy`,
      lastmod: abierta ? HOY : p.fecha,
      changefreq: abierta ? 'daily' : 'monthly',
      priority: abierta ? '0.8' : '0.6',
      contenido: htmlNotasPartido(p, seo, filas, slugVestuario),
      jsonLd: [
        {
          '@context': 'https://schema.org', '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Las Notas', item: `${SITE_URL}/notas` },
            { '@type': 'ListItem', position: 3, name: seo.h1, item: url },
          ],
        },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          name: `Jugadores del Real Zaragoza puntuados en el ${nombresNotas(p).partido}`,
          numberOfItems: filas.length,
          itemListElement: filas.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.nombre, url: `${SITE_URL}/jugador/${f.id}` })),
        },
      ],
    })
  }

  const ranking = rankingTemporada(cerradas).slice(0, 10)
  const visibles = partidos.filter(p => rutas.some(r => r.path === `/notas/${p.partido_id}`))
  const indice = {
    contenido: htmlNotasIndex(visibles, ranking),
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'ItemList',
      name: 'Notas de los jugadores del Real Zaragoza por partido',
      itemListElement: visibles.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: `Notas: ${nombresNotas(p).partido}`, url: `${SITE_URL}/notas/${p.partido_id}` })),
    }],
    lastmod: HOY,
  }
  return { rutas, indice }
}

const fechaLarga = d => new Date(`${d}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

function posicionJugador(pos) {
  const p = (pos || '').toUpperCase()
  if (p.startsWith('POR')) return 'portero'
  if (p === 'LD' || p === 'LI' || p.startsWith('DEF')) return 'defensa'
  if (p === 'MC' || p.startsWith('MED')) return 'centrocampista'
  if (p === 'ED' || p === 'EI' || p.startsWith('DEL')) return 'delantero'
  return 'sin definir'
}

async function rutasDinamicas() {
  // Temporada como la guarda otros_equipos_* (la 2026/27 es 2027).
  const ahora = new Date()
  const temporadaOtros = ahora.getMonth() >= 6 ? ahora.getFullYear() + 1 : ahora.getFullYear()
  const [porraAbierta, noticias, jugadores, rivales, partidos, calendario, liga, prediccion, otrosPartidos, otrosClas] = await Promise.all([
    consulta('porra_partidos', 'select=rival,sede,kickoff,jornada,competicion&abierto=eq.true&finalizado=eq.false&order=kickoff.asc&limit=1'),
    consulta('noticias', 'select=slug,titulo,meta_titulo,meta_descripcion,excerpt,imagen_url,og_imagen,created_at,updated_at&publicada=eq.true&order=created_at.desc'),
    consulta('players', 'select=id,name,position&is_zaragoza=eq.true'),
    consulta('rivales', 'select=id,nombre,estadio'),
    consulta('partidos', 'select=partido_id,rival,fecha,local,goles_local,goles_visitante,competicion,convocatoria,created_at,votacion_cerrada&order=fecha.desc'),
    consulta('porra_partidos', 'select=rival,sede,kickoff,fecha,jornada,competicion,goles_zaragoza,goles_rival,goleadores,finalizado,tv&kickoff=not.is.null&order=kickoff.asc'),
    consulta('liga_calendario', 'select=id,jornada,fecha,equipo_local,equipo_visitante,goles_local,goles_visitante&order=jornada.asc'),
    consulta('prediccion_liga', 'select=temporada,jornada,simulaciones,equipos,partidos_rz&order=temporada.desc,jornada.desc&limit=1'),
    consulta('otros_equipos_partidos', `select=equipo,jornada,fecha,hora,local,visitante,goles_local,goles_visitante&temporada=eq.${temporadaOtros}&order=jornada.asc,fecha.asc`),
    consulta('otros_equipos_clasificacion', `select=equipo,pos,nombre,pts,pj,g,e,p,gf,gc&temporada=eq.${temporadaOtros}&order=pos.asc`),
  ])

  const porra = seoPorra(porraAbierta[0])
  const rutas = [{ path: '/porra', ...porra, image: PORRA_OG_IMAGE, lastmod: HOY, changefreq: 'daily', priority: '1.0' }]

  // Predicción RZ Hub de cada partido de liga aún por jugar (para la descripción).
  const prediccionDe = p => (!p.competicion && !p.finalizado
    ? (prediccion[0]?.partidos_rz || []).find(x => x.jornada === p.jornada) || null
    : null)

  const proximo = proximoDeLista(calendario)
  const estadioRival = new Map(rivales.map(r => [r.nombre, r.estadio]))
  if (proximo) {
    const seo = seoProximoPartido(proximo, { prediccion: prediccionDe(proximo) })
    rutas.push({ path: '/proximo-partido', ...seo, contenido: htmlProximoPartido(proximo, estadioRival.get(proximo.rival), seo.h1), image: PORRA_OG_IMAGE, lastmod: HOY, changefreq: 'daily', priority: '1.0' })
  }
  // Calendario y clasificación: título con el próximo partido / el líder y
  // el contenido en HTML para quien no ejecuta JavaScript.
  rutas.push({ path: '/calendario', ...seoCalendario(proximo), contenido: htmlCalendario(calendario), lastmod: HOY, changefreq: 'daily', priority: '0.9' })
  if (liga.length) {
    const tabla = calcularClasificacion(liga)
    const jornada = jornadaJugada(liga)
    rutas.push({ path: '/clasificacion', ...seoClasificacion(tabla, jornada), contenido: htmlClasificacion(tabla, jornada), lastmod: HOY, changefreq: 'daily', priority: '0.9' })
  }
  // Microobjetivos de Ibai Gómez (bloques de 4 partidos).
  rutas.push({
    path: '/microobjetivos', title: 'Microobjetivos del Real Zaragoza: bloques de 4 partidos de Ibai Gómez | RZ Hub',
    description: 'Sigue los microobjetivos de Ibai Gómez: la temporada del Real Zaragoza en bloques de 4 partidos con su meta de puntos, el colchón acumulado y un simulador.',
    keywords: 'microobjetivos Ibai Gómez, bloques de 4 partidos Real Zaragoza, puntos Real Zaragoza, ascenso Real Zaragoza',
    lastmod: HOY, changefreq: 'weekly', priority: '0.8',
  })
  // Avisos (notificaciones push web).
  rutas.push({
    path: '/avisos', title: 'Avisos del Real Zaragoza en tu móvil, gratis y sin app | RZ Hub',
    description: 'Activa las notificaciones de RZ Hub y recibe en tu móvil toda la actualidad del Real Zaragoza: la previa de cada partido, la porra antes del saque y las notas al acabar.',
    keywords: 'notificaciones Real Zaragoza, avisos Real Zaragoza, alertas Real Zaragoza móvil, actualidad Real Zaragoza',
    lastmod: HOY, changefreq: 'monthly', priority: '0.7',
  })
  // Simulador del sorteo de dieciseisavos de la Copa del Rey 2026-27.
  rutas.push({
    path: '/sorteo-copa', title: 'Simulador del sorteo de la Copa del Rey: posibles rivales del Real Zaragoza | RZ Hub',
    description: 'Simula el sorteo de dieciseisavos de la Copa del Rey 2026-27: los 32 equipos, las reglas de la RFEF y la probabilidad de cada rival del Real Zaragoza.',
    keywords: 'sorteo Copa del Rey, simulador sorteo Copa, dieciseisavos Copa del Rey, rival Real Zaragoza Copa',
    lastmod: HOY, changefreq: 'daily', priority: '0.8',
  })
  // Predicción: título con el % de ascenso directo del Real Zaragoza.
  if (prediccion[0]) {
    rutas.push({
      path: '/prediccion', ...seoPrediccion(prediccion[0]), contenido: htmlPrediccion(prediccion[0]),
      jsonLd: [faqPrediccion(prediccion[0]), migas([['Clasificación', '/clasificacion'], ['Predicción', '/prediccion']])],
      lastmod: HOY, changefreq: 'daily', priority: '0.8',
    })
  }
  // Cantera y femenino: una página por equipo, con sus datos.
  for (const eq of EQUIPOS_OTROS) {
    const ps = otrosPartidos.filter(p => p.equipo === eq.id)
    const clas = otrosClas.filter(c => c.equipo === eq.id)
    if (!ps.length && !clas.length) continue
    rutas.push({
      path: rutaCantera(eq), ...seoCantera(eq, clas), contenido: htmlCantera(eq, ps, clas),
      jsonLd: [migas([['Cantera y femenino', rutaCantera(EQUIPOS_OTROS[0])], [eq.nombre, rutaCantera(eq)]])],
      lastmod: HOY, changefreq: 'daily', priority: '0.7',
    })
  }

  const [enfTodos, plantTodas] = await Promise.all([
    consulta('rivales_enfrentamientos', 'select=rival_id,fecha,competicion,jornada,sede,goles_zaragoza,goles_rival,goleadores_zaragoza&order=fecha.desc&limit=5000'),
    consulta('rivales_plantilla', 'select=rival_id,nombre,posicion&limit=5000'),
  ])
  const rivalPorNombre = new Map(rivales.map(r => [r.nombre, r]))
  const enfDe = nombre => { const r = rivalPorNombre.get(nombre); return r ? enfTodos.filter(m => m.rival_id === r.id) : [] }
  // Dónde ver: una página por partido aún por jugar (y /donde-ver = el próximo).
  for (const p of calendario.filter(x => !x.finalizado)) {
    const seo = seoDondeVer(p)
    const pregs = preguntasProximoPartido(p, estadioRival.get(p.rival))
    const contenido = `<main><h1>${esc(seo.h1)}</h1>${pregs.map(x => `<h2>${esc(x.pregunta)}</h2><p>${esc(x.respuesta)}</p>`).join('')}<p><a href="/partido/${slugPartido(p)}">Previa, once probable e historial</a> · <a href="/porra">La Porra</a> · <a href="/calendario">Calendario</a></p></main>`
    const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: pregs.map(x => ({ '@type': 'Question', name: x.pregunta, acceptedAnswer: { '@type': 'Answer', text: x.respuesta } })) }
    const base = { title: seo.title, description: seo.description, keywords: seo.keywords, contenido, jsonLd: [faq], changefreq: 'daily' }
    rutas.push({ path: `/donde-ver/${slugPartido(p)}`, ...base, lastmod: HOY, priority: p === proximo ? '0.9' : '0.5' })
    if (p === proximo) rutas.push({ path: '/donde-ver', ...base, lastmod: HOY, priority: '0.9' })
  }
  for (const p of calendario) {
    const seo = seoPartido(p, { prediccion: prediccionDe(p) })
    const historial = fraseHistorial(p.rival, enfDe(p.rival))
    const rivalFicha = rivalPorNombre.get(p.rival)
    const image = p.finalizado ? DEFAULT_OG_IMAGE : PORRA_OG_IMAGE
    rutas.push({
      path: `/partido/${slugPartido(p)}`,
      ...seo,
      image,
      jsonLd: [eventoPartido(p, { estadio: estadioRival.get(p.rival), description: seo.description, image })],
      ...(historial && !p.finalizado ? {
        keywords: `Real Zaragoza ${p.rival}, Real Zaragoza vs ${p.rival}, ${p.rival} Real Zaragoza, pronóstico Real Zaragoza ${p.rival}, historial Real Zaragoza ${p.rival}`,
        contenido: `<main><h1>${esc(seo.title.split(' | ')[0])}</h1><p>${esc(seo.description)}</p><h2>Historial</h2><p>${esc(historial)}</p>${rivalFicha ? `<p><a href="/rival/${esc(rivalFicha.id)}">Ficha del ${esc(p.rival)}: historial completo y plantilla</a> · <a href="/porra">Haz tu pronóstico en la Porra</a></p>` : ''}</main>`,
      } : {}),
      lastmod: p.finalizado ? p.fecha : p === proximo ? HOY : undefined,
      changefreq: p.finalizado ? 'monthly' : 'daily',
      priority: p === proximo ? '0.9' : p.finalizado ? '0.6' : '0.5',
    })
  }

  for (const n of noticias) {
    if (!n.slug) continue
    // Los tweets importados (Mundo Blanquillo) son contenido de terceros de
    // ~150 caracteres: indexarlos a cientos es "contenido copiado a escala"
    // para Google y puede hundir al dominio entero. Se quedan para los
    // usuarios y para compartir, pero noindex y fuera del sitemap.
    const esTweet = n.slug.startsWith('tweet-')
    rutas.push({
      noindex: esTweet,
      path: `/noticias/${n.slug}`,
      title: `${n.meta_titulo || n.titulo} | RZ Hub`,
      description: n.meta_descripcion || n.excerpt || n.titulo,
      image: n.og_imagen || n.imagen_url || DEFAULT_OG_IMAGE,
      sitemapImage: n.og_imagen || n.imagen_url || null,
      type: 'article',
      publishedTime: n.created_at,
      lastmod: n.updated_at || n.created_at,
      priority: '0.6',
    })
  }
  for (const j of jugadores) {
    rutas.push({
      path: `/jugador/${j.id}`,
      title: `${j.name} | Estadísticas del Real Zaragoza | RZ Hub`,
      description: `Partidos jugados, minutos, goles y nota media de la afición de ${j.name}, ${posicionJugador(j.position)} del Real Zaragoza, en la temporada 26/27.`,
      changefreq: 'weekly',
      priority: '0.6',
    })
  }
  for (const r of rivales) {
    const enf = enfTodos.filter(m => m.rival_id === r.id)
    const plant = plantTodas.filter(j => j.rival_id === r.id)
    const seo = seoRival(r, enf)
    rutas.push({
      path: `/rival/${r.id}`,
      ...seo,
      contenido: htmlRival(r, enf, plant, seo.title.split(' | ')[0]),
      jsonLd: [migas([['Rivales', '/rivales'], [r.nombre, `/rival/${r.id}`]])],
      changefreq: 'weekly',
      priority: balanceRival(enf).pj >= 20 ? '0.7' : '0.6',
    })
  }
  const notas = await datosNotas(partidos)
  rutas.push(...notas.rutas)
  return { rutas, extrasFijas: { '/notas': notas.indice } }
}

// ---------- escritura ----------

function bloqueSeo(r) {
  const url = `${SITE_URL}${r.path}`
  const image = r.image || DEFAULT_OG_IMAGE
  const description = r.description || ''
  const tags = [
    `<title data-seo-static>${esc(r.title)}</title>`,
    `<meta data-seo-static name="description" content="${esc(description)}" />`,
    r.keywords && `<meta data-seo-static name="keywords" content="${esc(r.keywords)}" />`,
    `<meta data-seo-static name="robots" content="${r.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    `<link data-seo-static rel="canonical" href="${esc(url)}" />`,
    `<meta data-seo-static property="og:title" content="${esc(r.title)}" />`,
    `<meta data-seo-static property="og:description" content="${esc(description)}" />`,
    `<meta data-seo-static property="og:url" content="${esc(url)}" />`,
    `<meta data-seo-static property="og:image" content="${esc(image)}" />`,
    `<meta data-seo-static property="og:type" content="${r.type || 'website'}" />`,
    `<meta data-seo-static property="og:site_name" content="RZ Hub" />`,
    `<meta data-seo-static property="og:locale" content="es_ES" />`,
    r.publishedTime && `<meta data-seo-static property="article:published_time" content="${esc(r.publishedTime)}" />`,
    ...(r.jsonLd || []).map(d => `<script data-seo-static type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`),
    `<meta data-seo-static name="twitter:card" content="summary_large_image" />`,
    `<meta data-seo-static name="twitter:site" content="@rzhub_" />`,
    `<meta data-seo-static name="twitter:title" content="${esc(r.title)}" />`,
    `<meta data-seo-static name="twitter:description" content="${esc(description)}" />`,
    `<meta data-seo-static name="twitter:image" content="${esc(image)}" />`,
  ]
  return `<!--seo:start-->\n    ${tags.filter(Boolean).join('\n    ')}\n    <!--seo:end-->`
}

function sitemap(rutas) {
  const urls = rutas.filter(r => !r.noindex).map(r => {
    const partes = [`<loc>${esc(`${SITE_URL}${r.path}`)}</loc>`]
    if (r.lastmod) partes.push(`<lastmod>${r.lastmod.slice(0, 10)}</lastmod>`)
    if (r.changefreq) partes.push(`<changefreq>${r.changefreq}</changefreq>`)
    if (r.priority) partes.push(`<priority>${r.priority}</priority>`)
    if (r.sitemapImage) partes.push(`<image:image><image:loc>${esc(r.sitemapImage)}</image:loc></image:image>`)
    return `  <url>${partes.join('')}</url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`
}

const PRIORIDAD_FIJAS = { '/': '1.0', '/noticias': '0.9', '/lineup': '0.9', '/mercado': '0.9', '/notas': '0.8', '/calendario': '0.8', '/estadisticas': '0.8', '/rivales': '0.8' }

// Avisa a Bing/Yandex/Seznam (IndexNow) de las URLs que han cambiado hace
// poco. Solo en el despliegue de producción de Vercel; nunca falla el build.
async function avisarIndexNow(rutas) {
  if (process.env.VERCEL_ENV !== 'production') return
  const limite = new Date(Date.now() - 3 * 86400_000).toISOString().slice(0, 10)
  const urls = rutas
    .filter(r => !r.noindex && (r.path === '/' || (r.lastmod && r.lastmod.slice(0, 10) >= limite)))
    .map(r => `${SITE_URL}${r.path}`)
  if (!urls.length) return
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: 'www.rzhub.es', key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: urls }),
      signal: AbortSignal.timeout(10_000),
    })
    console.log(`[prerender-seo] IndexNow: ${urls.length} URLs → HTTP ${res.status}`)
  } catch (e) {
    console.warn(`[prerender-seo] IndexNow no disponible: ${e.message}`)
  }
}

async function main() {
  const plantilla = readFileSync(join(DIST, 'index.html'), 'utf8')
  if (!/<!--seo:start-->[\s\S]*<!--seo:end-->/.test(plantilla)) throw new Error('dist/index.html no tiene el bloque <!--seo:start--> … <!--seo:end-->')

  const fijas = rutasFijas()
    .filter(r => r.path !== '/porra' && r.path !== '/proximo-partido')
    .map(r => ({ ...r, changefreq: 'daily', priority: PRIORIDAD_FIJAS[r.path] || '0.7' }))

  let dinamicas = []
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const { rutas: rd, extrasFijas } = await rutasDinamicas()
      dinamicas = rd
      for (const r of fijas) if (extrasFijas[r.path]) Object.assign(r, extrasFijas[r.path])
    } catch (e) {
      console.warn(`[prerender-seo] Supabase no disponible, solo páginas fijas: ${e.message}`)
    }
  } else {
    console.warn('[prerender-seo] Faltan VITE_SUPABASE_URL / VITE_SUPABASE_KEY: solo páginas fijas')
  }

  const rutas = [...fijas, ...dinamicas]
  for (const r of rutas) {
    let html = plantilla.replace(/<!--seo:start-->[\s\S]*<!--seo:end-->/, bloqueSeo(r))
    if (r.contenido) html = html.replace('<div id="root"></div>', `<div id="root">${r.contenido}</div>`)
    const destino = r.path === '' ? DIST : join(DIST, r.path)
    mkdirSync(destino, { recursive: true })
    writeFileSync(join(destino, 'index.html'), html)
  }
  writeFileSync(join(DIST, 'sitemap.xml'), sitemap(rutas))
  const indexables = rutas.filter(r => !r.noindex).length
  console.log(`[prerender-seo] ${rutas.length} páginas (${fijas.length} fijas, ${dinamicas.length} dinámicas); ${indexables} en sitemap.xml`)
  await avisarIndexNow(rutas)
}

main().catch(e => {
  // Nunca tumbar el despliegue por esto: la web funciona igual sin estas páginas.
  console.error('[prerender-seo] Error:', e)
})
