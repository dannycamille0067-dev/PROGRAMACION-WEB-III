// [ETIQUETA: LIBRERÍAS E ICONOS ESTADÍSTICA | Importa React, hooks y motor FIFO para gráfica configurable]
import React, { useState, useEffect } from 'react';
import { BarChart3, CheckCircle2, Layers, Printer } from 'lucide-react';
import { calcularKardexFIFO } from './Dashboard.jsx';

// [ETIQUETA: HELPER REGISTRO ACTIVO ESTADÍSTICA | Excluye registros dados de baja o inactivos]
const esRegistroActivo = (reg) => {
  if (!reg) return false;
  if (reg.activo === false || reg.eliminado === true) return false;
  const estadoTexto = String(reg.estado || reg.estadoRegistro || 'ACTIVO').toUpperCase();
  return estadoTexto !== 'BAJA' && estadoTexto !== 'INACTIVO';
};

// [ETIQUETA: COMPONENTE GRÁFICA DE BARRAS SVG | Soporta modo Todos, Un solo producto o Resumen general]
function GraficaBarrasMovimientos({
  resumenProductos,
  totales,
  modoGrafica,
  productoSeleccionado,
  onCambiarModoGrafica,
  onCambiarProductoSeleccionado
}) {
  const listaProductos = Array.isArray(resumenProductos) ? resumenProductos : [];

  // [ETIQUETA: CÁLCULO DE BARRAS SEGÚN MODO | Construye barras para Todos, Un producto o Resumen general]
  let barras = [];
  if (modoGrafica === 'RESUMEN') {
    const entTotal = Math.max(0, Number(totales?.cantEntrada) || 0);
    const salTotal = Math.max(0, Number(totales?.cantSalida) || 0);
    const saldTotal = Math.max(0, Number(totales?.cantSaldo) || 0);
    barras = [
      {
        etiqueta: 'Resumen General',
        subEtiqueta: `E:${entTotal} S:${salTotal} Saldo:${saldTotal}`,
        ent: entTotal,
        sal: salTotal,
        sald: saldTotal
      }
    ];
  } else if (modoGrafica === 'PRODUCTO') {
    const elegido =
      listaProductos.find((p) => String(p.detalle) === String(productoSeleccionado)) ||
      listaProductos[0];
    if (elegido) {
      const ent = Math.max(0, Number(elegido.cantEntrada) || 0);
      const sal = Math.max(0, Number(elegido.cantSalida) || 0);
      const sald = Math.max(0, Number(elegido.cantSaldo) || 0);
      barras = [
        {
          etiqueta: elegido.detalle || elegido.codigo || 'Producto',
          subEtiqueta: `E:${ent} S:${sal}`,
          ent,
          sal,
          sald
        }
      ];
    }
  } else {
    barras = listaProductos.map((prod, idx) => {
      const ent = Math.max(0, Number(prod.cantEntrada) || 0);
      const sal = Math.max(0, Number(prod.cantSalida) || 0);
      const sald = Math.max(0, Number(prod.cantSaldo) || 0);
      return {
        etiqueta: prod.detalle || prod.codigo || `#${idx + 1}`,
        subEtiqueta: `E:${ent} S:${sal}`,
        ent,
        sal,
        sald
      };
    });
  }

  const maxValor = Math.max(
    1,
    ...barras.map((b) => Math.max(b.ent, b.sal, b.sald))
  );

  const anchoBarra = 42;
  const separacionGrupo = modoGrafica === 'TODOS' ? 92 : 150;
  const margenIzq = 48;
  const margenSup = 24;
  const altoGrafica = 170;
  const anchoSvg = Math.max(460, margenIzq + barras.length * separacionGrupo + 28);
  const altoSvg = margenSup + altoGrafica + 56;

  return (
    <div className="space-y-3">
      {/* [ETIQUETA: CONTROLES DE MODO DE GRÁFICA | Permite elegir Todos, Un solo producto o Resumen general] */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 no-print">
          <span className="font-bold text-[#0a192f] uppercase">Gráfica:</span>
          <select
            value={modoGrafica}
            onChange={(e) => onCambiarModoGrafica(e.target.value)}
            className="border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-[#0a192f]"
          >
            <option value="TODOS">Todos los productos</option>
            <option value="PRODUCTO">Un solo producto</option>
            <option value="RESUMEN">Resumen general</option>
          </select>

          {modoGrafica === 'PRODUCTO' && listaProductos.length > 0 && (
            <select
              value={productoSeleccionado || listaProductos[0]?.detalle || ''}
              onChange={(e) => onCambiarProductoSeleccionado(e.target.value)}
              className="border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-[#0a192f]"
            >
              {listaProductos.map((p, idx) => (
                <option key={`${p.detalle}_${idx}`} value={p.detalle}>
                  {p.detalle}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-3 bg-emerald-600 inline-block" />
            Entradas
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-3 bg-amber-500 inline-block" />
            Salidas
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-3 bg-blue-700 inline-block" />
            Saldo
          </span>
        </div>
      </div>

      {barras.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-300">
          No hay movimientos activos para graficar en esta hoja.
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 bg-slate-50 p-3">
          <svg
            width={anchoSvg}
            height={altoSvg}
            viewBox={`0 0 ${anchoSvg} ${altoSvg}`}
            className="min-w-full"
            role="img"
            aria-label="Gráfica de barras de movimientos"
          >
            {/* [ETIQUETA: EJES Y LÍNEAS GUÍA | Dibuja escala vertical y eje base de la gráfica] */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = margenSup + altoGrafica * (1 - frac);
              const etiquetaY = Math.round(maxValor * frac);
              return (
                <g key={frac}>
                  <line
                    x1={margenIzq}
                    y1={y}
                    x2={anchoSvg - 16}
                    y2={y}
                    stroke="#cbd5e1"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <text
                    x={margenIzq - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="#475569"
                  >
                    {etiquetaY}
                  </text>
                </g>
              );
            })}

            <line
              x1={margenIzq}
              y1={margenSup + altoGrafica}
              x2={anchoSvg - 16}
              y2={margenSup + altoGrafica}
              stroke="#0a192f"
              strokeWidth="1.5"
            />

            {/* [ETIQUETA: BARRAS RENDERIZADAS | Dibuja columnas de Entrada, Salida y Saldo] */}
            {barras.map((item, idx) => {
              const baseX = margenIzq + 14 + idx * separacionGrupo;
              const hEnt = (item.ent / maxValor) * altoGrafica;
              const hSal = (item.sal / maxValor) * altoGrafica;
              const hSald = (item.sald / maxValor) * altoGrafica;

              const yBase = margenSup + altoGrafica;
              const wMini = Math.max(12, Math.floor((anchoBarra - 4) / 3));
              const limiteTexto = modoGrafica === 'TODOS' ? 14 : 26;
              const nombreCorto =
                String(item.etiqueta).length > limiteTexto
                  ? `${String(item.etiqueta).slice(0, limiteTexto)}…`
                  : String(item.etiqueta);

              return (
                <g key={`${item.etiqueta}_${idx}`}>
                  <rect
                    x={baseX}
                    y={yBase - hEnt}
                    width={wMini}
                    height={hEnt}
                    fill="#059669"
                  />
                  <rect
                    x={baseX + wMini + 2}
                    y={yBase - hSal}
                    width={wMini}
                    height={hSal}
                    fill="#f59e0b"
                  />
                  <rect
                    x={baseX + (wMini + 2) * 2}
                    y={yBase - hSald}
                    width={wMini}
                    height={hSald}
                    fill="#1d4ed8"
                  />
                  <text
                    x={baseX + (wMini * 3 + 4) / 2}
                    y={yBase + 14}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#0a192f"
                  >
                    {nombreCorto}
                  </text>
                  <text
                    x={baseX + (wMini * 3 + 4) / 2}
                    y={yBase + 26}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#475569"
                  >
                    {item.subEtiqueta}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

// [ETIQUETA: COMPONENTE ESTADÍSTICA | Permite elegir hojas, configurar gráfica e imprimir 1 o varias hojas]
export default function Estadistica({ inventarioActivo }) {
  const datos = inventarioActivo?.datos || {};
  const hojas = Array.isArray(datos.hojas) ? datos.hojas : [];
  const hojaInicial =
    datos.hojaActiva && hojas.includes(datos.hojaActiva) ? datos.hojaActiva : hojas[0] || 'TODAS';

  const [hojaSeleccionada, setHojaSeleccionada] = useState(hojaInicial);
  const [modoImpresionTodas, setModoImpresionTodas] = useState(false);
  const [modoGrafica, setModoGrafica] = useState('TODOS');
  const [productoSeleccionado, setProductoSeleccionado] = useState('');

  useEffect(() => {
    const siguiente =
      datos.hojaActiva && hojas.includes(datos.hojaActiva) ? datos.hojaActiva : hojas[0] || 'TODAS';
    setHojaSeleccionada(siguiente);
  }, [inventarioActivo?.id, datos.hojaActiva]);

  useEffect(() => {
    const restaurarVista = () => setModoImpresionTodas(false);
    window.addEventListener('afterprint', restaurarVista);
    return () => window.removeEventListener('afterprint', restaurarVista);
  }, []);

  const itemsBase = Array.isArray(datos.items) ? datos.items : [];
  const movimientosBase = Array.isArray(datos.movimientos) ? datos.movimientos : [];

  const calcularResumenHoja = (nombreHoja) => {
    const itemsActivos = itemsBase.filter(
      (it) => esRegistroActivo(it) && (!nombreHoja || nombreHoja === 'TODAS' || it.hoja === nombreHoja)
    );
    const activos = movimientosBase.filter((mov) => {
      const coincideHoja =
        !nombreHoja || nombreHoja === 'TODAS' || !mov.hoja || String(mov.hoja) === String(nombreHoja);
      return coincideHoja && esRegistroActivo(mov);
    });
    const totalUnidades = activos.reduce(
      (acc, mov) => acc + (Number(mov.cantidad ?? mov.entrada ?? mov.salida ?? 0) || 0),
      0
    );
    const fifo = calcularKardexFIFO(itemsActivos, activos);
    return {
      cantidadMovimientos: activos.length,
      totalUnidades,
      resumenProductos: fifo.resumenProductos || [],
      totales: fifo.totales || {}
    };
  };

  const hojasAMostrar =
    modoImpresionTodas || hojaSeleccionada === 'TODAS'
      ? hojas.length > 0
        ? hojas
        : ['General']
      : [hojaSeleccionada || 'General'];

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-6 space-y-5">
      {/* [ETIQUETA: ESTILOS IMPRESIÓN ESTADÍSTICA | Oculta navegación y controles al imprimir] */}
      <style>{`
        @media print {
          .no-print, nav, aside { display: none !important; }
          .print-hoja { page-break-after: always; break-after: page; }
          .print-hoja:last-child { page-break-after: auto; break-after: auto; }
        }
      `}</style>

      {/* [ETIQUETA: ENCABEZADO ESTADÍSTICA | Selector de hoja y botones de impresión] */}
      <div className="bg-white border-2 border-[#0a192f] shadow-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0a192f] uppercase flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-700" />
            <span>Estadística del Inventario</span>
          </h2>
          <p className="text-xs text-slate-600">
            Inventario: <b>{inventarioActivo?.nombre || 'Sin nombre'}</b>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <select
            value={hojaSeleccionada}
            onChange={(e) => {
              setModoImpresionTodas(false);
              setHojaSeleccionada(e.target.value);
            }}
            className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0a192f] focus:outline-none focus:border-[#0a192f]"
          >
            <option value="TODAS">Todas las hojas</option>
            {hojas.map((h) => (
              <option key={h} value={h}>
                Hoja: {h}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setModoImpresionTodas(false);
              setTimeout(() => window.print(), 50);
            }}
            className="px-3 py-1.5 bg-[#0a192f] hover:bg-blue-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir Hoja</span>
          </button>

          {hojas.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setModoImpresionTodas(true);
                setTimeout(() => window.print(), 50);
              }}
              className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Todas las Hojas</span>
            </button>
          )}
        </div>
      </div>

      {/* [ETIQUETA: SECCIÓN ESTADÍSTICA Y GRÁFICA POR HOJA | Tarjetas de resumen y gráfica configurable] */}
      <div className="space-y-6">
        {hojasAMostrar.map((nombreHoja) => {
          const { cantidadMovimientos, totalUnidades, resumenProductos, totales } =
            calcularResumenHoja(nombreHoja);
          return (
            <div
              key={nombreHoja}
              className="print-hoja bg-white border-2 border-[#0a192f] p-4 shadow space-y-4"
            >
              <p className="text-xs font-bold uppercase text-[#0a192f]">Hoja: {nombreHoja}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-300 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Movimientos Activos</p>
                    <p className="text-2xl font-extrabold text-[#0a192f] mt-1">
                      {cantidadMovimientos}
                    </p>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                </div>

                <div className="bg-slate-50 border border-slate-300 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">
                      Unidades en Movimientos Activos
                    </p>
                    <p className="text-2xl font-extrabold text-[#0a192f] mt-1">
                      {totalUnidades.toLocaleString('es-BO')}
                    </p>
                  </div>
                  <Layers className="w-8 h-8 text-blue-700" />
                </div>
              </div>

              <GraficaBarrasMovimientos
                resumenProductos={resumenProductos}
                totales={totales}
                modoGrafica={modoGrafica}
                productoSeleccionado={productoSeleccionado}
                onCambiarModoGrafica={setModoGrafica}
                onCambiarProductoSeleccionado={setProductoSeleccionado}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}