// [ETIQUETA: LIBRERÍAS E ICONOS REPORTES | Importa React, hooks, iconos y motor FIFO para reporte y descarga PDF]
import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Printer, Filter, Download } from 'lucide-react';
import { calcularKardexFIFO } from './Dashboard.jsx';

// [ETIQUETA: HELPER REGISTRO ACTIVO REPORTE | Excluye registros desactivados o dados de baja]
const esRegistroActivo = (reg) => {
  if (!reg) return false;
  if (reg.activo === false || reg.eliminado === true) return false;
  const estadoTexto = String(reg.estado || reg.estadoRegistro || 'ACTIVO').toUpperCase();
  return estadoTexto !== 'BAJA' && estadoTexto !== 'INACTIVO';
};

// [ETIQUETA: FORMATO NUMÉRICO REPORTE | Formatea enteros y decimales al estilo boliviano es-BO]
const fmtEntero = (val) => String(Math.round(Number(val) || 0));
const fmtDecimal = (val) => {
  const n = Number(val) || 0;
  return n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// [ETIQUETA: CARGADOR DINÁMICO JSPDF | Carga jsPDF y jspdf-autotable en navegador para descarga directa de PDF]
const cargarLibreriaPDF = () =>
  new Promise((resolve, reject) => {
    if (window.jspdf?.jsPDF && window.jspdf.jsPDF.API?.autoTable) {
      resolve(window.jspdf.jsPDF);
      return;
    }

    const cargarScript = (src) =>
      new Promise((res, rej) => {
        const existente = document.querySelector(`script[src="${src}"]`);
        if (existente) {
          if (existente.dataset.cargado === 'true') {
            res();
            return;
          }
          existente.addEventListener('load', res, { once: true });
          existente.addEventListener('error', rej, { once: true });
          return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => {
          script.dataset.cargado = 'true';
          res();
        };
        script.onerror = rej;
        document.head.appendChild(script);
      });

    cargarScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')
      .then(() =>
        cargarScript(
          'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'
        )
      )
      .then(() => {
        if (window.jspdf?.jsPDF) {
          resolve(window.jspdf.jsPDF);
        } else {
          reject(new Error('No se pudo inicializar jsPDF'));
        }
      })
      .catch(reject);
  });

// [ETIQUETA: COMPONENTE REPORTES | Imprime y descarga automáticamente PDF con formato PEPS/FIFO sin datos desactivados]
export default function Reportes({ inventarioActivo }) {
  const datos = inventarioActivo?.datos || {};
  const hojas = Array.isArray(datos.hojas) ? datos.hojas : [];
  const hojaInicial =
    datos.hojaActiva && hojas.includes(datos.hojaActiva) ? datos.hojaActiva : hojas[0] || 'TODAS';

  const [hojaSeleccionada, setHojaSeleccionada] = useState(hojaInicial);
  const [modoImpresionTodas, setModoImpresionTodas] = useState(false);
  const [filtroCodigo, setFiltroCodigo] = useState('');
  const [descargandoPDF, setDescargandoPDF] = useState(false);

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
  const filtroLimpio = filtroCodigo.trim().toLowerCase();

  // [ETIQUETA: CONSTRUCCIÓN DE FILAS PEPS POR HOJA | Filtra solo activos y aplica búsqueda por código o detalle]
  const construirFilasHoja = (nombreHoja) => {
    const itemsActivos = itemsBase.filter(
      (it) => esRegistroActivo(it) && (!nombreHoja || nombreHoja === 'TODAS' || it.hoja === nombreHoja)
    );
    const movsActivos = movimientosBase.filter(
      (mov) => esRegistroActivo(mov) && (!nombreHoja || nombreHoja === 'TODAS' || mov.hoja === nombreHoja)
    );
    const calc = calcularKardexFIFO(itemsActivos, movsActivos);
    if (!filtroLimpio) return calc.filasKardex;
    return calc.filasKardex.filter(
      (f) =>
        String(f.codigo || '').toLowerCase().includes(filtroLimpio) ||
        String(f.detalle || f.producto || '').toLowerCase().includes(filtroLimpio)
    );
  };

  const hojasAImprimir =
    modoImpresionTodas || hojaSeleccionada === 'TODAS'
      ? hojas.length > 0
        ? hojas
        : ['General']
      : [hojaSeleccionada || 'General'];

  // [ETIQUETA: DESCARGA AUTOMÁTICA DE PDF | Genera y descarga el archivo .pdf con las hojas seleccionadas]
  const handleDescargarPDF = async (todasLasHojas = false) => {
    if (descargandoPDF) return;
    setDescargandoPDF(true);

    try {
      const JsPDF = await cargarLibreriaPDF();
      const doc = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });

      const listaHojasExportar =
        todasLasHojas || hojaSeleccionada === 'TODAS'
          ? hojas.length > 0
            ? hojas
            : ['General']
          : [hojaSeleccionada || 'General'];

      const nombreInv = String(inventarioActivo?.nombre || 'Inventario').trim();
      const fechaHoy = new Date().toISOString().split('T')[0];

      listaHojasExportar.forEach((nombreHoja, idxHoja) => {
        if (idxHoja > 0) doc.addPage();

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(10, 25, 47);
        doc.text(`REPORTE KARDEX PEPS / FIFO — ${nombreInv.toUpperCase()}`, 14, 14);

        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);
        doc.text(`HOJA: ${String(nombreHoja).toUpperCase()}   |   FECHA EMISIÓN: ${fechaHoy}`, 14, 20);

        const filasHoja = construirFilasHoja(nombreHoja);
        const bodyRows =
          filasHoja.length === 0
            ? [[{ content: 'No hay movimientos activos en esta hoja.', colSpan: 11, styles: { halign: 'center' } }]]
            : filasHoja.map((fila) => [
                fila.nro || '',
                fila.fecha || '0',
                fila.codigo || '0',
                fila.detalle || '',
                fmtDecimal(fila.cu),
                fmtEntero(fila.cantEntrada),
                fmtEntero(fila.cantSalida),
                fmtDecimal(fila.cantSaldo),
                fmtDecimal(fila.costoEntrada),
                fmtDecimal(fila.costoSalida),
                fmtDecimal(fila.costoSaldo)
              ]);

        doc.autoTable({
          startY: 24,
          theme: 'grid',
          styles: {
            fontSize: 7.5,
            cellPadding: 1.8,
            textColor: [15, 23, 42],
            lineColor: [148, 163, 184],
            lineWidth: 0.2
          },
          headStyles: {
            fillColor: [226, 232, 240],
            textColor: [10, 25, 47],
            fontStyle: 'bold',
            halign: 'center',
            valign: 'middle'
          },
          columnStyles: {
            0: { halign: 'center', cellWidth: 10 },
            1: { halign: 'left', cellWidth: 22 },
            2: { halign: 'left', cellWidth: 24 },
            3: { halign: 'left' },
            4: { halign: 'right', cellWidth: 20 },
            5: { halign: 'right', cellWidth: 19 },
            6: { halign: 'right', cellWidth: 19 },
            7: { halign: 'right', cellWidth: 21, fontStyle: 'bold' },
            8: { halign: 'right', cellWidth: 23 },
            9: { halign: 'right', cellWidth: 23 },
            10: { halign: 'right', cellWidth: 25, fontStyle: 'bold' }
          },
          head: [
            [
              { content: 'N°', rowSpan: 2 },
              { content: 'FECHA', rowSpan: 2 },
              { content: 'CÓDIGO', rowSpan: 2 },
              { content: 'DETALLE', rowSpan: 2 },
              { content: 'C/U', rowSpan: 2 },
              { content: 'CANTIDAD', colSpan: 3 },
              { content: 'COSTO EN BOLIVIANOS', colSpan: 3 }
            ],
            ['ENTRADA', 'SALIDA', 'SALDO', 'ENTRADA', 'SALIDA', 'SALDO']
          ],
          body: bodyRows
        });
      });

      const sufijoHoja =
        todasLasHojas || hojaSeleccionada === 'TODAS'
          ? 'Todas_las_hojas'
          : String(hojaSeleccionada).replace(/[^a-zA-Z0-9_-]/g, '_');
      const nombreArchivo = `Kardex_${nombreInv.replace(/[^a-zA-Z0-9_-]/g, '_')}_${sufijoHoja}_${fechaHoy}.pdf`;

      doc.save(nombreArchivo);
    } catch (error) {
      console.error('Error al descargar PDF:', error);
      window.print();
    } finally {
      setDescargandoPDF(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-6 space-y-5">
      {/* [ETIQUETA: ESTILOS IMPRESIÓN REPORTE | Mantiene el formato de tabla PEPS limpio al imprimir] */}
      <style>{`
        @media print {
          .no-print, nav, aside { display: none !important; }
          .print-hoja { page-break-after: always; break-after: page; }
          .print-hoja:last-child { page-break-after: auto; break-after: auto; }
        }
      `}</style>

      {/* [ETIQUETA: BARRA SUPERIOR REPORTES | Selector de hoja, filtro, impresión y descarga directa PDF] */}
      <div className="bg-white border-2 border-[#0a192f] shadow-md p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0a192f] uppercase flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-700" />
            <span>Reporte Kardex PEPS / FIFO</span>
          </h2>
          <p className="text-xs text-slate-600">
            Inventario: <b>{inventarioActivo?.nombre || 'Sin nombre'}</b>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={hojaSeleccionada}
            onChange={(e) => {
              setModoImpresionTodas(false);
              setHojaSeleccionada(e.target.value);
            }}
            className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0a192f]"
          >
            <option value="TODAS">Todas las hojas</option>
            {hojas.map((h) => (
              <option key={h} value={h}>
                Hoja: {h}
              </option>
            ))}
          </select>

          <div className="relative flex items-center">
            <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-2.5" />
            <input
              type="text"
              value={filtroCodigo}
              onChange={(e) => setFiltroCodigo(e.target.value)}
              placeholder="Filtrar código o detalle..."
              className="border border-slate-300 pl-8 pr-3 py-1.5 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => handleDescargarPDF(false)}
            disabled={descargandoPDF}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{descargandoPDF ? 'Generando PDF...' : 'Descargar PDF'}</span>
          </button>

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

      {/* [ETIQUETA: TABLAS KARDEX IMPRESIÓN | Formato PEPS/FIFO sin datos desactivados] */}
      <div className="space-y-6">
        {hojasAImprimir.map((nombreHoja) => {
          const filasHoja = construirFilasHoja(nombreHoja);
          return (
            <div
              key={nombreHoja}
              className="print-hoja bg-white border-2 border-[#0a192f] shadow-md overflow-x-auto"
            >
              <div className="bg-slate-100 border-b border-slate-400 px-3 py-1.5 text-xs font-bold text-[#0a192f] uppercase">
                HOJA: {nombreHoja}
              </div>
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-200 text-[#0a192f] border-b border-slate-400">
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 w-10 text-center font-bold">
                      N°
                    </th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-left font-bold">
                      FECHA
                    </th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-left font-bold">
                      CÓDIGO
                    </th>
                    <th rowSpan="2" className="py-2 px-3 border border-slate-400 text-left font-bold">
                      DETALLE
                    </th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-right font-bold">
                      C/U
                    </th>
                    <th colSpan="3" className="py-1.5 px-2 border border-slate-400 text-center font-bold">
                      CANTIDAD
                    </th>
                    <th colSpan="3" className="py-1.5 px-2 border border-slate-400 text-center font-bold">
                      COSTO EN BOLIVIANOS
                    </th>
                  </tr>
                  <tr className="bg-slate-200 text-[#0a192f] border-b border-slate-400">
                    <th className="py-1.5 px-2 border border-slate-400 text-right font-bold">ENTRADA</th>
                    <th className="py-1.5 px-2 border border-slate-400 text-right font-bold">SALIDA</th>
                    <th className="py-1.5 px-2 border border-slate-400 text-right font-bold">SALDO</th>
                    <th className="py-1.5 px-2 border border-slate-400 text-right font-bold">ENTRADA</th>
                    <th className="py-1.5 px-2 border border-slate-400 text-right font-bold">SALIDA</th>
                    <th className="py-1.5 px-2 border border-slate-400 text-right font-bold">SALDO</th>
                  </tr>
                </thead>
                <tbody>
                  {filasHoja.length === 0 ? (
                    <tr>
                      <td colSpan="11" className="py-6 text-center text-slate-500 border border-slate-300">
                        No hay movimientos activos en esta hoja.
                      </td>
                    </tr>
                  ) : (
                    filasHoja.map((fila) => (
                      <tr key={fila.id} className="border-b border-slate-300 text-slate-900">
                        <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono">
                          {fila.nro || ''}
                        </td>
                        <td className="py-1.5 px-2 border-r border-slate-300 font-mono">
                          {fila.fecha || '0'}
                        </td>
                        <td className="py-1.5 px-2 border-r border-slate-300 font-mono">
                          {fila.codigo || '0'}
                        </td>
                        <td className="py-1.5 px-3 border-r border-slate-300">{fila.detalle || ''}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {fmtDecimal(fila.cu)}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {fmtEntero(fila.cantEntrada)}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {fmtEntero(fila.cantSalida)}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono font-bold">
                          {fmtDecimal(fila.cantSaldo)}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {fmtDecimal(fila.costoEntrada)}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {fmtDecimal(fila.costoSalida)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono font-bold">
                          {fmtDecimal(fila.costoSaldo)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </div>
  );
}