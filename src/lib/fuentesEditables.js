// Tipografía editable para las plantillas (como en Figma): familia, peso,
// tamaño, interlineado, espaciado entre letras, mayúsculas, cursiva y
// colores. Las fuentes de Google se cargan solo cuando se eligen.

export const FUENTES = [
  { familia: 'Archivo', pesos: [300, 400, 500, 600, 700, 800, 900], cursiva: true },
  { familia: 'Humane', pesos: [300, 400, 500, 600, 700], local: true },
  { familia: 'Anton', pesos: [400] },
  { familia: 'Bebas Neue', pesos: [400] },
  { familia: 'League Gothic', pesos: [400] },
  { familia: 'Oswald', pesos: [300, 400, 500, 600, 700] },
  { familia: 'Teko', pesos: [300, 400, 500, 600, 700] },
  { familia: 'Barlow Condensed', pesos: [400, 500, 600, 700, 800, 900], cursiva: true },
  { familia: 'Montserrat', pesos: [400, 500, 600, 700, 800, 900], cursiva: true },
  { familia: 'Poppins', pesos: [400, 500, 600, 700, 800, 900], cursiva: true },
  { familia: 'Inter', pesos: [400, 500, 600, 700, 800, 900], cursiva: true },
]

export const NOMBRE_PESO = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' }

export const fuenteDe = familia => FUENTES.find(f => f.familia === familia) || FUENTES[0]

// Peso disponible más cercano al pedido.
export function pesoValido(familia, peso) {
  const { pesos } = fuenteDe(familia)
  return pesos.reduce((m, p) => (Math.abs(p - peso) < Math.abs(m - peso) ? p : m), pesos[0])
}

// Cadena para ctx.font.
export function cssFuente(t, tam) {
  const f = fuenteDe(t.familia)
  const cursiva = t.cursiva && f.cursiva ? 'italic ' : ''
  return `${cursiva}${pesoValido(t.familia, t.peso)} ${tam}px "${f.familia}", sans-serif`
}

const pedidas = new Map()
export function cargarFuente(t) {
  if (typeof document === 'undefined') return Promise.resolve()
  const f = fuenteDe(t.familia)
  const peso = pesoValido(t.familia, t.peso)
  const cursiva = t.cursiva && f.cursiva
  const clave = `${f.familia}|${peso}|${cursiva}`
  if (!pedidas.has(clave)) {
    let hoja = Promise.resolve()
    if (!f.local) {
      hoja = new Promise(r => {
        const l = document.createElement('link')
        l.rel = 'stylesheet'
        l.href = `https://fonts.googleapis.com/css2?family=${f.familia.replace(/ /g, '+')}:ital,wght@${cursiva ? `1,${peso}` : `0,${peso}`}&display=swap`
        l.onload = r; l.onerror = r
        document.head.appendChild(l)
      })
    }
    pedidas.set(clave, hoja.then(() => document.fonts.load(cssFuente(t, 100))).catch(() => null))
  }
  return pedidas.get(clave)
}
