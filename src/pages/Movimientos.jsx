// [ETIQUETA: LIBRERÍAS E ICONOS MOVIMIENTOS | Importa React y botones de acción para baja lógica, activar y eliminar]
import React from 'react';
import { Power, RotateCcw, Trash2, ArrowLeftRight } from 'lucide-react';

// [ETIQUETA: HELPER ESTADO MOVIMIENTO | Determina si un movimiento está ACTIVO o en BAJA]
const estaActivoMov = (mov) => {
  if (!mov) return false;
  if (mov.activo === false) return false;
  const est = String(mov.estado || mov.estadoRegistro || 'ACTIVO').toUpperCase();
  return est !== 'BAJA' && est !== 'INACTIVO';
};

// [ETIQUETA: COMPONENTE MOVIMIENTOS | Gestiona movimientos en hoja y control de Baja Lógica / Activar / Eliminar]
export default function Movimientos({ inventarioActivo, onActualizarInventario }) {
  const datos = inventarioActivo?.datos || {};
  const hojas = Array.isArray(datos.hojas) ? datos.hojas : [];
  const hojaActivaId = datos.hojaActivaId || hojas[0]?.id || null;
  const movimientos = Array.isArray(datos.movimientos) ? datos.movimientos : [];

  const movimientosHoja = movimientos.filter(
    (mov) => !hojaActivaId || !mov.hojaId || String(mov.hojaId) === String(hojaActivaId)
  );

  // [ETIQUETA: HANDLER BAJA / ACTIVAR MOVIMIENTO | Alterna entre ACTIVO y BAJA y guarda en inventario]
  const handleAlternarBajaMovimiento = async (movObjetivo, activar) => {
    if (!inventarioActivo || typeof onActualizarInventario !== 'function') return;

    const movimientosActualizados = movimientos.map((m) => {
      const mismoId =
        m.id !== undefined && movObjetivo.id !== undefined
          ? String(m.id) === String(movObjetivo.id)
          : m === movObjetivo;

      if (!mismoId) return m;

      return {
        ...m,
        activo: Boolean(activar),
        estado: activar ? 'ACTIVO' : 'BAJA',
        estadoRegistro: activar ? 'ACTIVO' : 'BAJA'
      };
    });

    await onActualizarInventario({
      ...inventarioActivo,
      datos: {
        ...datos,
        movimientos: movimientosActualizados
      }
    });
  };

  // [ETIQUETA: HANDLER ELIMINAR MOVIMIENTO PERMANENTE | Borra para siempre el movimiento y guarda en inventario]
  const handleEliminarMovimientoPermanente = async (movObjetivo) => {
    if (!inventarioActivo || typeof onActualizarInventario !== 'function') return;

    const movimientosRestantes = movimientos.filter((m) => {
      if (m.id !== undefined && movObjetivo.id !== undefined) {
        return String(m.id) !== String(movObjetivo.id);
      }
      return m !== movObjetivo;
    });

    await onActualizarInventario({
      ...inventarioActivo,
      datos: {
        ...datos,
        movimientos: movimientosRestantes
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-6 space-y-6">
      {/* [ETIQUETA: TABLA DE MOVIMIENTOS | Lista todos los movimientos de la hoja activa] */}
      <div className="bg-white border-2 border-[#0a192f] shadow-md overflow-x-auto">
        <div className="bg-[#0a192f] text-white px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-bold uppercase">
          <ArrowLeftRight className="w-4 h-4 text-blue-300" />
          <span>Movimientos de la Hoja</span>
        </div>

        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[#112240] text-white">
              <th className="py-2 px-3 border border-slate-400 text-left">Fecha</th>
              <th className="py-2 px-3 border border-slate-400 text-left">Código</th>
              <th className="py-2 px-3 border border-slate-400 text-left">Detalle</th>
              <th className="py-2 px-3 border border-slate-400 text-center">Estado</th>
              <th className="py-2 px-3 border border-slate-400 text-right">Cantidad</th>
            </tr>
          </thead>
          <tbody>
            {movimientosHoja.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-6 text-center text-slate-500 border border-slate-300">
                  No hay movimientos registrados en esta hoja.
                </td>
              </tr>
            ) : (
              movimientosHoja.map((mov, idx) => {
                const activo = estaActivoMov(mov);
                return (
                  <tr
                    key={mov.id || idx}
                    className={activo ? 'hover:bg-blue-50' : 'bg-slate-100 text-slate-500'}
                  >
                    <td className="py-1.5 px-3 border border-slate-300">{mov.fecha || '-'}</td>
                    <td className="py-1.5 px-3 border border-slate-300 font-mono font-bold">
                      {mov.codigo || '-'}
                    </td>
                    <td className="py-1.5 px-3 border border-slate-300">
                      {mov.detalle || mov.descripcion || 'Sin detalle'}
                    </td>
                    <td className="py-1.5 px-3 border border-slate-300 text-center font-bold">
                      <span
                        className={`px-2 py-0.5 text-[11px] ${
                          activo ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {activo ? 'ACTIVO' : 'BAJA'}
                      </span>
                    </td>
                    <td className="py-1.5 px-3 border border-slate-300 text-right font-semibold">
                      {Number(mov.cantidad ?? mov.entrada ?? mov.salida ?? 0)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* [ETIQUETA: BLOQUE CONTROL DE REGISTROS EN HOJA | Baja lógica, Activar y Eliminar permanente en Movimientos] */}
      <div className="bg-white border-2 border-[#0a192f] shadow-md p-4">
        <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0a192f] mb-3">
          CONTROL DE REGISTROS EN HOJA (BAJA LÓGICA / ACTIVAR / ELIMINAR)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#0a192f] text-white">
                <th className="py-2 px-3 border border-slate-400 text-left">CÓDIGO</th>
                <th className="py-2 px-3 border border-slate-400 text-left">DETALLE</th>
                <th className="py-2 px-3 border border-slate-400 text-center">ESTADO</th>
                <th className="py-2 px-3 border border-slate-400 text-center">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {movimientosHoja.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-5 text-center text-slate-500 border border-slate-300">
                    No hay registros en esta hoja para controlar.
                  </td>
                </tr>
              ) : (
                movimientosHoja.map((mov, idx) => {
                  const activo = estaActivoMov(mov);
                  return (
                    <tr
                      key={mov.id || idx}
                      className={activo ? 'bg-white' : 'bg-slate-200 text-slate-600'}
                    >
                      <td className="py-2 px-3 border border-slate-300 font-mono">
                        {mov.codigo || '-'}
                      </td>
                      <td className="py-2 px-3 border border-slate-300">
                        {mov.detalle || mov.descripcion || 'Sin detalle'}
                      </td>
                      <td className="py-2 px-3 border border-slate-300 text-center font-extrabold">
                        {activo ? 'ACTIVO' : 'BAJA'}
                      </td>
                      <td className="py-2 px-3 border border-slate-300 text-center">
                        <div className="inline-flex items-center justify-center gap-2">
                          {activo ? (
                            <button
                              type="button"
                              onClick={() => handleAlternarBajaMovimiento(mov, false)}
                              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1 rounded-sm"
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>Baja</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAlternarBajaMovimiento(mov, true)}
                              className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1 rounded-sm"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Activar</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleEliminarMovimientoPermanente(mov)}
                            className="px-3 py-1 bg-red-700 hover:bg-red-800 text-white font-bold inline-flex items-center gap-1 rounded-sm"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}