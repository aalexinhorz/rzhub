// Descarga las últimas publicaciones de cuentas de Instagram (profesionales)
// con la Graph API (búsqueda de cuentas profesionales) para analizarlas.
// Uso: node --env-file=.env.local scripts/instagram-referencias.mjs <carpeta> [n] [cuenta…]
// Necesita IG_TOKEN e IG_USER_ID en .env.local.
import { writeFileSync } from 'node:fs'

const V = 'v23.0'
const { IG_TOKEN: token, IG_USER_ID: yo } = process.env
const [carpeta = '.', n = '300', ...cuentas] = process.argv.slice(2)
const lista = cuentas.length ? cuentas : ['433', 'onefootball', '_rzhub']
const CAMPOS = 'id,timestamp,media_type,media_product_type,like_count,comments_count,caption,permalink'

for (const u of lista) {
  const posts = []
  let despues = ''
  while (posts.length < Number(n)) {
    const media = `media${despues ? `.after(${despues})` : ''}.limit(50){${CAMPOS}}`
    const url = `https://graph.facebook.com/${V}/${yo}?fields=business_discovery.username(${u}){username,followers_count,media_count,${media}}&access_token=${token}`
    const j = await (await fetch(url)).json()
    if (j.error) { console.log(`@${u}: ${j.error.message}`); break }
    const m = j.business_discovery.media
    posts.push(...m.data)
    const siguiente = m.paging?.cursors?.after
    if (!siguiente || siguiente === despues || !m.data.length) break
    despues = siguiente
    await new Promise(r => setTimeout(r, 400))
  }
  writeFileSync(`${carpeta}/${u}.json`, JSON.stringify(posts, null, 1))
  console.log(`@${u}: ${posts.length} publicaciones (${posts.at(-1)?.timestamp?.slice(0, 10)} → ${posts[0]?.timestamp?.slice(0, 10)})`)
}
