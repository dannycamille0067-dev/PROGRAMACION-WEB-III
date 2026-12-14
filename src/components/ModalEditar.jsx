import React, { useState, useEffect, useRef } from 'react';
import { X, Save } from 'lucide-react';

export default function ModalEditar({
  abierto,
  titulo,
  campos = [],
  datosIniciales = null,
  onCerrar,
  onGuardar
}) {
  const [formState, setFormState] = useState({});
  const yaInicializadoRef = useRef(false);

  useEffect(() => {
    if (!abierto) {
      yaInicializadoRef.current = false;
      return;
    }

    if (yaInicializadoRef.current) return;
    yaInicializadoRef.current = true;

    const inicial = {};
    for (let i = 0; i < campos.length; i++) {
      const campo = campos[i];
      const nombreCampo = campo.name;

      if (
        datosIniciales &&
        datosIniciales[nombreCampo] !== undefined &&
        datosIniciales[nombreCampo] !== null
      ) {
        inicial[nombreCampo] = datosIniciales[nombreCampo];
      } else if (campo.defaultValue !== undefined) {
        inicial[nombreCampo] = campo.defaultValue;
      } else if (
        campo.type === 'select' &&
        Array.isArray(campo.options) &&
        campo.options.length > 0
      ) {
        inicial[nombreCampo] = campo.options[0].value;
      } else {
        inicial[nombreCampo] = '';
      }
    }

    setFormState(inicial);
  }, [abierto, campos, datosIniciales]);

  if (!abierto) return null;

  const handleChange = (nombreCampo, valor) => {
    setFormState((prev) => ({
      ...prev,
      [nombreCampo]: valor
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onGuardar({ ...formState });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-[#0a192f] shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="bg-[#0a192f] text-white px-4 py-2.5 flex justify-between items-center">
          <h3 className="text-xs font-bold uppercase tracking-wider">{titulo}</h3>
          <button
            type="button"
            onClick={onCerrar}
            className="text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          {campos.map((campo) => {
            const valorActual =
              formState[campo.name] !== undefined && formState[campo.name] !== null
                ? formState[campo.name]
                : '';
            const esRequerido = campo.required === true;

            return (
              <div key={campo.name}>
                <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                  {campo.label}
                </label>

                {campo.type === 'select' ? (
                  <select
                    value={valorActual}
                    required={esRequerido}
                    onChange={(e) => handleChange(campo.name, e.target.value)}
                    className="w-full border border-slate-400 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-[#0a192f]"
                  >
                    {(campo.options || []).map((op, idx) => (
                      <option key={`${op.value}_${idx}`} value={op.value}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={campo.type || 'text'}
                    step={campo.type === 'number' ? 'any' : undefined}
                    value={valorActual}
                    required={esRequerido}
                    placeholder={campo.placeholder || ''}
                    onChange={(e) => handleChange(campo.name, e.target.value)}
                    className="w-full border border-slate-400 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-[#0a192f]"
                  />
                )}
              </div>
            );
          })}

          <div className="pt-3 border-t border-slate-200 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onCerrar}
              className="px-3 py-1.5 border border-slate-400 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#0a192f] hover:bg-blue-900 text-white text-xs font-bold flex items-center space-x-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}