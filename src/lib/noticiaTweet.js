// Los tweets importados como noticias (slug "tweet-…") llegan con todo el
// texto en el título. Aquí se convierten en noticia: titular = la primera
// frase (sin el emoji ni el "OFICIAL |" del principio, y con los hashtags
// como palabras), entradilla y cuerpo = el resto, partido en párrafos donde
// el tweet usa un emoji (👉🏻, 🔜…). La nota de "Publicado originalmente en X"
// se queda al final. Las demás noticias no se tocan.

const PREFIJOS = /^(OFICIAL|ÚLTIMA HORA|ULTIMA HORA|EXCLUSIVA|URGENTE|DIRECTO|BREAKING)\s*[|:·–-]\s*/i
// #RealZaragoza → Real Zaragoza; #DeportivoAragón → Deportivo Aragón.
const sinHashtags = t => t.replace(/#([\p{L}\d_]+)/gu, (_, h) => h.replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2'))

export const esTweet = post => !!post?.slug?.startsWith('tweet-')

export function partirTweet(texto) {
  let t = String(texto || '').trim()
  t = t.replace(/^[^\p{L}\p{N}#¡¿"«(]+/u, '') // emoji y símbolos del principio
  const pre = t.match(PREFIJOS)
  const etiqueta = pre ? pre[1].toUpperCase() : null
  if (pre) t = t.slice(pre[0].length)
  t = sinHashtags(t)
  // Primera frase (hasta . ! ? seguido de espacio o del final).
  const m = t.match(/^(.{12,}?[.!?])(\s+|$)/su)
  let titular = m ? m[1] : t
  let resto = m ? t.slice(m[0].length) : ''
  // Si la frase es larguísima, se corta en los dos puntos.
  if (titular.length > 150 && titular.includes(':')) {
    const i = titular.indexOf(':')
    resto = `${titular.slice(i + 1).trim()} ${resto}`.trim()
    titular = titular.slice(0, i)
  }
  titular = titular.replace(/\.$/, '').trim()
  // Párrafo nuevo antes de cada emoji que abre frase.
  const cuerpo = resto.replace(/\s+(?=\p{Extended_Pictographic})/gu, '\n\n').trim()
  return { titular, cuerpo, etiqueta }
}

/** La noticia lista para mostrar (los tweets, convertidos; el resto, igual). */
export function noticiaLegible(post) {
  if (!esTweet(post)) return post
  const { titular, cuerpo, etiqueta } = partirTweet(post.titulo)
  const nota = String(post.contenido || '').trim()
  // Entradilla = el primer párrafo; cuerpo = el resto y la nota de X al final.
  const [primera = '', ...demas] = cuerpo.split('\n\n')
  return {
    ...post,
    titulo: titular || post.titulo,
    excerpt: post.excerpt || primera || null,
    contenido: [...(post.excerpt ? [primera] : []), ...demas, nota].filter(Boolean).join('\n\n'),
    etiquetaTweet: etiqueta,
  }
}
