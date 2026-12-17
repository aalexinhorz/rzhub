import { useEffect, useRef, useState } from 'react'
import { contextoGrafico, ESCALA, slug } from '../../lib/graficosComun'
import { ANCHO, ALTO, TIPO_TITULAR, ZONA_FOTO, dibujarPortada } from '../../lib/graficoPortada'
import { leerLocal, useFotoArrastrable, useGuardarLocal } from '../../lib/graficosHooks'
import AccionesGrafico from './AccionesGrafico'
import { CampoFoto } from './comunes'
import { CampoCirculo } from './CamposPrueba'
import { arrastreConCirculo, circuloDe, zonaCirculo } from '../../lib/graficosPrueba'
import { CampoTitular, TipografiaTitular } from './TitularPortada'
import { useTipoTitular } from '../../lib/useTipoTitular'

// Plantilla "Portada": foto a toda página, titular enorme centrado abajo
// (tipografía editable, *destacado* en caja) y flechitas de "desliza".
const INICIAL = {
  titulo: 'Las camisetas del Real Zaragoza que *nunca olvidaremos*',
  destacado: 'caja', tipo: TIPO_TITULAR, flechas: true, velo: 100, credito: '', ajusteFoto: { zoom: 1, dx: 0, dy: 0 },
}

export default function GraficoPortada({ logo, fuentesListas }) {
  const canvasRef = useRef(null)
  const [datos, setDatos] = useState(() => leerLocal('redaccion_grafico_portada2', INICIAL))
  useGuardarLocal('redaccion_grafico_portada2', datos)
  const cambiar = c => setDatos(d => ({ ...d, ...c }))
  const setAjuste = ajusteFoto => cambiar({ ajusteFoto })
  const { foto, elegirFoto, handlers: arrastreFondo, retoque } = useFotoArrastrable(ZONA_FOTO, datos.ajusteFoto, setAjuste)
  const circ = circuloDe(datos)
  const fc = useFotoArrastrable(zonaCirculo(circ), datos.ajusteCirculo || { zoom: 1, dx: 0, dy: 0 }, ajusteCirculo => cambiar({ ajusteCirculo }))
  const handlers = arrastreConCirculo(arrastreFondo, datos.circulo && fc.foto ? fc.handlers : null, circ, datos.circulo && datos.moverCirculo ? pos => cambiar({ circuloPos: { ...(datos.circuloPos || {}), ...pos } }) : null)
  const { tipo, cargadas } = useTipoTitular(datos.tipo)

  useEffect(() => {
    const c = canvasRef.current
    if (c) dibujarPortada(contextoGrafico(c), { ...datos, tipo }, { logo, foto, fotoCirculo: fc.foto })
  }) // tras cada render: dibujar es barato
  void fuentesListas; void cargadas

  return (
    <div className="graficos-cuerpo">
      <div className="graficos-vista">
        <canvas ref={canvasRef} width={ANCHO * ESCALA} height={ALTO * ESCALA} className="graficos-canvas" {...handlers} />
        <AccionesGrafico canvasRef={canvasRef} nombreArchivo={`rzhub-${slug(datos.titulo.replace(/[*_]/g, ''))}.jpg`} />
      </div>
      <form className="graficos-form" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend>Textos</legend>
          <CampoTitular titulo={datos.titulo} onTitulo={titulo => cambiar({ titulo })} destacado={datos.destacado} onDestacado={destacado => cambiar({ destacado })} />
          <p className="graficos-nota">Los colores de la caja y de su letra se cambian en «Tipografía del titular». Con tamaño automático se reparte solo en hasta 4 líneas.</p>
          <label className="graficos-check"><input type="checkbox" checked={datos.flechas !== false} onChange={e => cambiar({ flechas: e.target.checked })} /> Flechitas (para portada de carrusel)</label>
        </fieldset>
        <TipografiaTitular tipo={tipo} onChange={t => cambiar({ tipo: t })} />
        <CampoFoto foto={foto} retoque={retoque} elegirFoto={elegirFoto} ajuste={datos.ajusteFoto} setAjuste={setAjuste} credito={datos.credito} onCredito={credito => cambiar({ credito })} />
        <CampoCirculo datos={datos} cambiar={cambiar} fc={fc} />
        {foto && (
          <label className="graficos-campo">
            Oscuro de abajo: {datos.velo ?? 100} %
            <input type="range" min="0" max="100" step="5" value={datos.velo ?? 100} onChange={e => cambiar({ velo: Number(e.target.value) })} />
          </label>
        )}
      </form>
    </div>
  )
}
