import { useEffect, useState } from 'react'
import { TIPO_TITULAR } from './graficoPortada'
import { cargarFuente } from './fuentesEditables'

// Tipografía guardada + la de serie. Los colores de serie de antes (caja
// amarilla, letra azul) pasan a los nuevos. Devuelve también un contador
// que cambia al cargar las fuentes (para volver a dibujar).
export function useTipoTitular(guardado = {}, deSerie = TIPO_TITULAR) {
  const tipo = {
    ...deSerie, ...guardado,
    ...(deSerie === TIPO_TITULAR && guardado.colorDestacado === '#ffd500' && (!guardado.colorCaja || guardado.colorCaja === '#0b2a86') ? { colorDestacado: TIPO_TITULAR.colorDestacado, colorCaja: TIPO_TITULAR.colorCaja } : {}),
  }
  const [cargadas, setCargadas] = useState(0)
  const clave = `${tipo.familia}|${tipo.peso}|${tipo.pesoAlt}|${tipo.cursiva}`
  useEffect(() => {
    let activo = true
    Promise.all([cargarFuente(tipo), cargarFuente({ ...tipo, peso: tipo.pesoAlt })]).then(() => { if (activo) setCargadas(n => n + 1) })
    return () => { activo = false }
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  return { tipo, cargadas }
}
