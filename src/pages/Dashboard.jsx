
// [ETIQUETA: LIBRERÍAS Y COMPONENTES | Importa React (useState), iconos lucide-react, Sidebar y ModalEditar]
import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  FileSpreadsheet,
  Layers,
  ListOrdered,
  Power,
  RotateCcw
} from 'lucide-react';
import Sidebar from '../components/Sidebar.jsx';
import ModalEditar from '../components/ModalEditar.jsx';

// [ETIQUETA: HELPERS DE FORMATO Y CÁLCULO | Formatea enteros, decimales (es-BO), nombres de catálogo y C/U]
const fmtEntero = (val) => String(Math.round(Number(val) || 0));

const fmtDecimal = (val) => {
  const n = Number(val) || 0;
  return n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const obtenerNombreCatalogo = (reg) => {
  if (!reg) return '';
  const nom = String(reg.nombre || '').trim();
  const desc = String(reg.descripcion || '').trim();
  if (nom && desc && nom.toLowerCase() !== desc.toLowerCase()) {
    return `${nom} - ${desc}`;
  }
  return nom || desc || String(reg.codigo || '').trim();
};

const obtenerCostoUnitarioMov = (mov) => {
  if (!mov) return 0;
  if (mov.costoUnitario !== undefined && mov.costoUnitario !== null && mov.costoUnitario !== '') {
    const cu = Number(mov.costoUnitario);
    if (!Number.isNaN(cu)) return cu;
  }
  const cant = Number(mov.cantidad) || 0;
  const total = Number(mov.costoTotal) || 0;
  return cant > 0 && total > 0 ? total / cant : 0;
};

const calcularSaldoLotes = (arrLotes = []) => {
  let saldoCant = 0;
  let saldoCosto = 0;
  for (let m = 0; m < arrLotes.length; m++) {
    saldoCant += Number(arrLotes[m].cantidadRestante) || 0;
    saldoCosto += (Number(arrLotes[m].cantidadRestante) || 0) * (Number(arrLotes[m].cu) || 0);
  }
  return { saldoCant, saldoCosto };
};

// [ETIQUETA: HELPER ESTADO ACTIVO | Verifica si un registro está activo y no dado de baja]
const estaRegistroActivo = (reg) => {
  if (!reg) return false;
  if (reg.activo === false || reg.eliminado === true) return false;
  const estado = String(reg.estado || reg.estadoRegistro || 'ACTIVO').toUpperCase();
  return estado !== 'BAJA' && estado !== 'INACTIVO';
};

// [ETIQUETA: MOTOR CONTABLE KARDEX PEPS / FIFO | Calcula lotes, entradas, salidas por capas FIFO, saldos y resumen]
export const calcularKardexFIFO = (itemsHoja, movimientosHoja) => {
  const ordenProductos = [];
  const lotesPorProducto = {};
  const filasPorProducto = {};
  const metaProducto = {};

  // [ETIQUETA: PROCESAMIENTO DE STOCK INICIAL | Crea lotes iniciales por producto activo]
  const itemsActivos = itemsHoja.filter((it) => estaRegistroActivo(it));

  for (let i = 0; i < itemsActivos.length; i++) {
    const it = itemsActivos[i];
    const prod = String(it.nombre || '').trim();
    if (!prod) continue;

    if (!lotesPorProducto[prod]) {
      lotesPorProducto[prod] = [];
      filasPorProducto[prod] = [];
      ordenProductos.push(prod);
      metaProducto[prod] = {
        codigo: it.codigo || String(ordenProductos.length),
        detalle: prod,
        unidad: it.unidad || '',
        categoria: it.categoria || '',
        subcategoria: it.subcategoria || ''
      };
    } else {
      if (it.codigo) metaProducto[prod].codigo = it.codigo;
      if (it.unidad) metaProducto[prod].unidad = it.unidad;
      if (it.categoria) metaProducto[prod].categoria = it.categoria;
      if (it.subcategoria) metaProducto[prod].subcategoria = it.subcategoria;
    }

    const cantIni = Math.round(
      Number(it.stockInicial !== undefined && it.stockInicial !== '' ? it.stockInicial : 0) || 0
    );
    const cuItem =
      Number(it.precioCompra !== undefined && it.precioCompra !== '' ? it.precioCompra : it.costoUnitario) || 0;
    const costoIni =
      it.costoTotalInicial !== undefined && it.costoTotalInicial !== '' && Number(it.costoTotalInicial) > 0
        ? Number(it.costoTotalInicial)
        : cuItem * cantIni;
    const cuIni = cantIni > 0 ? (costoIni > 0 ? costoIni / cantIni : cuItem) : cuItem;

    if (cantIni > 0) {
      lotesPorProducto[prod].push({ cantidadRestante: cantIni, cu: cuIni });
      const { saldoCant, saldoCosto } = calcularSaldoLotes(lotesPorProducto[prod]);
      const esPrimeraFilaProd = filasPorProducto[prod].length === 0;

      filasPorProducto[prod].push({
        id: `ini_${it.id}_${i}`,
        origenId: it.id,
        esMovimiento: false,
        nro: esPrimeraFilaProd ? ordenProductos.indexOf(prod) + 1 : '',
        fecha: it.fechaIngreso || '',
        codigo: metaProducto[prod].codigo,
        producto: prod,
        detalle: prod,
        cu: cuIni,
        cantEntrada: cantIni,
        cantSalida: 0,
        cantSaldo: saldoCant,
        costoEntrada: costoIni,
        costoSalida: 0,
        costoSaldo: saldoCosto,
        observacion: ''
      });
    }
  }

  // [ETIQUETA: PROCESAMIENTO DE ENTRADAS Y SALIDAS PEPS | Apila lotes en ENTRADA y descuenta los más antiguos en SALIDA]
  const movsActivos = movimientosHoja.filter((mov) => estaRegistroActivo(mov));

  for (let i = 0; i < movsActivos.length; i++) {
    const mov = movsActivos[i];
    const prod = String(mov.itemNombre || mov.detalle || '').trim();
    if (!prod) continue;

    if (!lotesPorProducto[prod]) {
      lotesPorProducto[prod] = [];
      filasPorProducto[prod] = [];
      ordenProductos.push(prod);
      metaProducto[prod] = {
        codigo: mov.codigo || String(ordenProductos.length),
        detalle: prod,
        unidad: '',
        categoria: '',
        subcategoria: ''
      };
    }

    const codigoProd = mov.codigo || metaProducto[prod].codigo || '';
    const tipo = String(mov.tipo || 'ENTRADA').trim().toUpperCase();
    const cantMov = Math.round(Number(mov.cantidad) || 0);
    const cuMov = obtenerCostoUnitarioMov(mov);

    if (tipo === 'ENTRADA') {
      const costoMov = cantMov * cuMov;
      lotesPorProducto[prod].push({ cantidadRestante: cantMov, cu: cuMov });
      const { saldoCant, saldoCosto } = calcularSaldoLotes(lotesPorProducto[prod]);
      const esPrimeraFilaProd = filasPorProducto[prod].length === 0;

      filasPorProducto[prod].push({
        id: mov.id,
        origenId: mov.id,
        esMovimiento: true,
        nro: esPrimeraFilaProd ? ordenProductos.indexOf(prod) + 1 : '',
        fecha: mov.fecha || '',
        codigo: codigoProd,
        producto: prod,
        detalle: prod,
        cu: cuMov,
        cantEntrada: cantMov,
        cantSalida: 0,
        cantSaldo: saldoCant,
        costoEntrada: costoMov,
        costoSalida: 0,
        costoSaldo: saldoCosto,
        observacion: mov.observacion || ''
      });
    } else {
      let porSacar = cantMov;
      const arrLotes = lotesPorProducto[prod];
      let tramoIdx = 0;
      let ultimoCuUsado = cuMov;

      for (let m = 0; m < arrLotes.length; m++) {
        if (porSacar <= 0) break;
        const lote = arrLotes[m];
        if (lote.cantidadRestante <= 0) continue;

        const tomado = Math.min(lote.cantidadRestante, porSacar);
        lote.cantidadRestante -= tomado;
        porSacar -= tomado;

        const cuTramo = cuMov > 0 ? cuMov : lote.cu;
        ultimoCuUsado = cuTramo;
        const costoSalidaTramo = tomado * cuTramo;
        const { saldoCant, saldoCosto } = calcularSaldoLotes(arrLotes);
        const esPrimeraFilaProd = filasPorProducto[prod].length === 0;

        filasPorProducto[prod].push({
          id: `${mov.id}_${tramoIdx}`,
          origenId: mov.id,
          esMovimiento: true,
          nro: esPrimeraFilaProd ? ordenProductos.indexOf(prod) + 1 : '',
          fecha: mov.fecha || '',
          codigo: codigoProd,
          producto: prod,
          detalle: prod,
          cu: cuTramo,
          cantEntrada: 0,
          cantSalida: tomado,
          cantSaldo: saldoCant,
          costoEntrada: 0,
          costoSalida: costoSalidaTramo,
          costoSaldo: saldoCosto,
          observacion: mov.observacion || ''
        });
        tramoIdx++;
      }

      if (porSacar > 0) {
        const { saldoCant, saldoCosto } = calcularSaldoLotes(arrLotes);
        const esPrimeraFilaProd = filasPorProducto[prod].length === 0;

        filasPorProducto[prod].push({
          id: `${mov.id}_faltante`,
          origenId: mov.id,
          esMovimiento: true,
          nro: esPrimeraFilaProd ? ordenProductos.indexOf(prod) + 1 : '',
          fecha: mov.fecha || '',
          codigo: codigoProd,
          producto: prod,
          detalle: prod,
          cu: ultimoCuUsado,
          cantEntrada: 0,
          cantSalida: porSacar,
          cantSaldo: saldoCant - porSacar,
          costoEntrada: 0,
          costoSalida: porSacar * ultimoCuUsado,
          costoSaldo: saldoCosto - porSacar * ultimoCuUsado,
          observacion: mov.observacion || ''
        });
      }
    }
  }

  // [ETIQUETA: CONSOLIDACIÓN DE FILAS Y RESUMEN GENERAL | Genera filasKardex, resumenProductos y totales globales]
  const filasKardex = [];
  for (let p = 0; p < ordenProductos.length; p++) {
    const listaFilas = filasPorProducto[ordenProductos[p]] || [];
    for (let f = 0; f < listaFilas.length; f++) {
      filasKardex.push(listaFilas[f]);
    }
  }

  const resumenProductos = [];
  let totalResumenCantEntrada = 0;
  let totalResumenCantSalida = 0;
  let totalResumenCantSaldo = 0;
  let totalResumenCostoEntrada = 0;
  let totalResumenCostoSalida = 0;
  let totalResumenCostoSaldo = 0;

  for (let i = 0; i < ordenProductos.length; i++) {
    const nombreProd = ordenProductos[i];
    const listaFilas = filasPorProducto[nombreProd] || [];
    let entCant = 0;
    let salCant = 0;
    let entCosto = 0;
    let salCosto = 0;
    let primeraFecha = '';
    let ultimoCu = 0;

    for (let f = 0; f < listaFilas.length; f++) {
      entCant += Number(listaFilas[f].cantEntrada) || 0;
      salCant += Number(listaFilas[f].cantSalida) || 0;
      entCosto += Number(listaFilas[f].costoEntrada) || 0;
      salCosto += Number(listaFilas[f].costoSalida) || 0;
      if (!primeraFecha && listaFilas[f].fecha) primeraFecha = listaFilas[f].fecha;
      if (listaFilas[f].cu !== undefined && listaFilas[f].cu !== null) {
        ultimoCu = Number(listaFilas[f].cu) || 0;
      }
    }

    const saldoNetoCant = entCant - salCant;
    const saldoNetoCosto = entCosto - salCosto;

    totalResumenCantEntrada += entCant;
    totalResumenCantSalida += salCant;
    totalResumenCantSaldo += saldoNetoCant;
    totalResumenCostoEntrada += entCosto;
    totalResumenCostoSalida += salCosto;
    totalResumenCostoSaldo += saldoNetoCosto;

    resumenProductos.push({
      nro: i + 1,
      fecha: primeraFecha,
      codigo: metaProducto[nombreProd]?.codigo || '',
      detalle: nombreProd,
      cu: ultimoCu,
      cantEntrada: entCant,
      cantSalida: salCant,
      cantSaldo: saldoNetoCant,
      costoEntrada: entCosto,
      costoSalida: salCosto,
      costoSaldo: saldoNetoCosto
    });
  }

  return {
    filasKardex,
    resumenProductos,
    lotesPorProducto,
    metaProducto,
    totales: {
      cantEntrada: totalResumenCantEntrada,
      cantSalida: totalResumenCantSalida,
      cantSaldo: totalResumenCantSaldo,
      costoEntrada: totalResumenCostoEntrada,
      costoSalida: totalResumenCostoSalida,
      costoSaldo: totalResumenCostoSaldo
    }
  };
};

// [ETIQUETA: COMPONENTE DASHBOARD PRINCIPAL | Gestiona hojas, submódulos, tablas y operaciones CRUD]
export default function Dashboard({
  inventarioActivo,
  usuarioActivo,
  submoduloActivo,
  setSubmoduloActivo,
  onActualizarInventario
}) {
  // [ETIQUETA: ESTADOS DE HOJAS, FILTROS, MODAL Y PERMISOS | Controla hoja activa, selección de fila y rol ADMIN]
  const datosBase = inventarioActivo?.datos || {};
  const hojasDisponibles = Array.isArray(datosBase.hojas) ? datosBase.hojas : [];

  const [hojaActiva, setHojaActiva] = useState(
    datosBase.hojaActiva && hojasDisponibles.includes(datosBase.hojaActiva)
      ? datosBase.hojaActiva
      : hojasDisponibles[0] || ''
  );
  const [creandoHoja, setCreandoHoja] = useState(hojasDisponibles.length === 0);
  const [nombreNuevaHoja, setNombreNuevaHoja] = useState('');
  const [vistaKardex, setVistaKardex] = useState('producto');
  const [filtroProducto, setFiltroProducto] = useState('TODOS');

  const [filaSeleccionada, setFilaSeleccionada] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [notificacion, setNotificacion] = useState('');

  const esAdmin = String(usuarioActivo?.rol || 'ADMIN').toUpperCase() === 'ADMIN';
  const tc = Number(inventarioActivo?.tipoCambio) || 6.96;

  // [ETIQUETA: FILTRADO POR HOJA Y CÁLCULO KARDEX | Extrae ítems/movimientos de la hoja y calcula FIFO sobre activos]
  const hojaActualTrabajo = hojasDisponibles.includes(hojaActiva)
    ? hojaActiva
    : hojasDisponibles[0] || '';
  const tieneHojas = hojasDisponibles.length > 0;

  const todosLosItems = Array.isArray(datosBase.items) ? datosBase.items : [];
  const itemsDeHoja =
    tieneHojas && hojaActualTrabajo
      ? todosLosItems.filter((it) => it.hoja === hojaActualTrabajo)
      : [];

  const todosLosMovimientos = Array.isArray(datosBase.movimientos) ? datosBase.movimientos : [];
  const movimientosDeHoja =
    tieneHojas && hojaActualTrabajo
      ? todosLosMovimientos.filter((mov) => mov.hoja === hojaActualTrabajo)
      : [];

  const kardexCalculado = calcularKardexFIFO(itemsDeHoja, movimientosDeHoja);
  const filasFIFO = kardexCalculado.filasKardex;
  const resumenLista = kardexCalculado.resumenProductos;
  const metaProductos = kardexCalculado.metaProducto;

  // [ETIQUETA: LISTA MOVIMIENTOS DESACTIVADOS EN HOJA | Mantiene visibles en gris los movimientos dados de baja]
  const movimientosDesactivadosHoja = movimientosDeHoja.filter((mov) => !estaRegistroActivo(mov));

  const productosUnicos = resumenLista.map((r) => r.detalle);
  const filasActivasFiltradas =
    filtroProducto === 'TODOS'
      ? filasFIFO
      : filasFIFO.filter((f) => f.producto === filtroProducto);

  const filasDesactivadasFiltradas =
    filtroProducto === 'TODOS'
      ? movimientosDesactivadosHoja
      : movimientosDesactivadosHoja.filter(
          (m) => String(m.itemNombre || m.detalle || '').trim() === filtroProducto
        );

  const sumaUnidadesStock = Number(kardexCalculado.totales.cantSaldo) || 0;
  const sumaValorBs = Number(kardexCalculado.totales.costoSaldo) || 0;
  const sumaValorSus = tc > 0 ? sumaValorBs / tc : 0;

  const mostrarAviso = (texto) => {
    setNotificacion(texto);
    setTimeout(() => setNotificacion(''), 2500);
  };

  // [ETIQUETA: SELECCIÓN DE HOJA ACTIVA | Actualiza hoja activa y guarda hojaActiva en datos del inventario]
  const handleSeleccionarHoja = async (hojaElegida) => {
    setHojaActiva(hojaElegida);
    setFilaSeleccionada(null);
    setFiltroProducto('TODOS');
    if (inventarioActivo && typeof onActualizarInventario === 'function') {
      await onActualizarInventario({
        ...inventarioActivo,
        datos: {
          ...datosBase,
          hojaActiva: hojaElegida
        }
      });
    }
  };

  // [ETIQUETA: CRUD CREATE HOJA | Valida nombre no vacío/duplicado y guarda nueva hoja en el inventario]
  const handleAgregarHoja = async (e) => {
    e.preventDefault();
    const limpia = nombreNuevaHoja.trim();
    if (!limpia) {
      mostrarAviso('Escriba un nombre para la hoja.');
      return;
    }

    if (hojasDisponibles.some((h) => h.toLowerCase() === limpia.toLowerCase())) {
      await handleSeleccionarHoja(limpia);
      setCreandoHoja(false);
      setNombreNuevaHoja('');
      return;
    }

    const nuevasHojas = [...hojasDisponibles, limpia];
    await onActualizarInventario({
      ...inventarioActivo,
      datos: {
        ...datosBase,
        hojaActiva: limpia,
        hojas: nuevasHojas,
        items: todosLosItems,
        movimientos: todosLosMovimientos,
        proveedores: Array.isArray(datosBase.proveedores) ? datosBase.proveedores : [],
        categorias: Array.isArray(datosBase.categorias) ? datosBase.categorias : [],
        subcategorias: Array.isArray(datosBase.subcategorias) ? datosBase.subcategorias : [],
        unidades: Array.isArray(datosBase.unidades) ? datosBase.unidades : []
      }
    });

    setHojaActiva(limpia);
    setCreandoHoja(false);
    setNombreNuevaHoja('');
    setFilaSeleccionada(null);
    setFiltroProducto('TODOS');
    mostrarAviso(`Hoja "${limpia}" creada.`);
  };

  // [ETIQUETA: CRUD DELETE HOJA + VALIDACIÓN ROL ADMIN | Elimina la hoja y sus ítems/movimientos asociados]
  const handleEliminarHoja = async (hojaAEliminar) => {
    if (!esAdmin) {
      mostrarAviso('Permiso denegado: solo ADMIN puede eliminar hojas.');
      return;
    }

    if (!window.confirm(`¿Eliminar la hoja "${hojaAEliminar}" y todos sus registros?`)) return;

    const nuevasHojas = hojasDisponibles.filter((h) => h !== hojaAEliminar);
    const siguienteHoja = nuevasHojas[0] || '';
    await onActualizarInventario({
      ...inventarioActivo,
      datos: {
        ...datosBase,
        hojaActiva: siguienteHoja,
        hojas: nuevasHojas,
        items: todosLosItems.filter((it) => it.hoja !== hojaAEliminar),
        movimientos: todosLosMovimientos.filter((m) => m.hoja !== hojaAEliminar)
      }
    });

    setHojaActiva(siguienteHoja);
    setCreandoHoja(nuevasHojas.length === 0);
    setFilaSeleccionada(null);
    setFiltroProducto('TODOS');
    mostrarAviso(`Hoja "${hojaAEliminar}" eliminada.`);
  };

  // [ETIQUETA: HELPER SINCRONIZACIÓN STOCK | Recalcula stock y costo unitario de cada ítem activo desde el Kardex FIFO]
  const sincronizarStockDesdeFIFO = (listaItems, listaMovs) => {
    const itemsSoloActivos = listaItems.filter((it) => estaRegistroActivo(it));
    const movsSoloActivos = listaMovs.filter((m) => estaRegistroActivo(m));
    const calc = calcularKardexFIFO(itemsSoloActivos, movsSoloActivos);
    const resumenMap = {};
    for (let i = 0; i < calc.resumenProductos.length; i++) {
      resumenMap[calc.resumenProductos[i].detalle] = calc.resumenProductos[i];
    }

    return listaItems.map((it) => {
      if (!estaRegistroActivo(it) || it.hoja !== hojaActualTrabajo) return it;
      const rProd = resumenMap[String(it.nombre || '').trim()];
      const saldoCant = rProd ? Number(rProd.cantSaldo) || 0 : Number(it.stock) || 0;
      const saldoCosto = rProd ? Number(rProd.costoSaldo) || 0 : 0;
      const cuActual = saldoCant > 0 ? saldoCosto / saldoCant : Number(it.precioCompra) || 0;
      return {
        ...it,
        stock: Math.round(saldoCant),
        precioCompra: Number(cuActual.toFixed(2))
      };
    });
  };

  // [ETIQUETA: HELPER CATÁLOGOS DINÁMICOS | Construye opciones para <select> de unidades, categorías y subcategorías]
  const construirOpcionesCatalogo = (listaCatalogo, labelVacio) => {
    if (!Array.isArray(listaCatalogo) || listaCatalogo.length === 0) {
      return [{ value: '', label: labelVacio }];
    }
    const opciones = [];
    for (let i = 0; i < listaCatalogo.length; i++) {
      const reg = listaCatalogo[i];
      if (!estaRegistroActivo(reg)) continue;
      const texto = obtenerNombreCatalogo(reg);
      if (texto) {
        opciones.push({
          value: texto,
          label: reg.codigo ? `${reg.codigo} - ${texto}` : texto
        });
      }
    }
    return opciones.length > 0 ? opciones : [{ value: '', label: labelVacio }];
  };

  const opcionesUnidades = construirOpcionesCatalogo(datosBase.unidades, 'Sin unidades registradas');
  const opcionesCategorias = construirOpcionesCatalogo(datosBase.categorias, 'Sin categorías registradas');
  const opcionesSubcategorias = construirOpcionesCatalogo(
    datosBase.subcategorias,
    'Sin subcategorías registradas'
  );

  // [ETIQUETA: ESQUEMA DE SUBMÓDULOS | Define columnas y campos de formulario para ítems, kardex y catálogos]
  const construirCamposItem = (incluirFecha) => [
    ...(incluirFecha
      ? [
          {
            name: 'fecha',
            label: 'Fecha',
            type: 'date',
            defaultValue: new Date().toISOString().split('T')[0]
          }
        ]
      : []),
    { name: 'codigo', label: 'Código', placeholder: 'COD-01' },
    {
      name: 'nombre',
      label: 'Nombre / Detalle del Producto',
      placeholder: 'Bizhub 423 Magnetic roller Separator'
    },
    {
      name: 'stock',
      label: 'Cantidad / Stock',
      type: 'number',
      defaultValue: incluirFecha ? 1 : 0
    },
    { name: 'precioCompra', label: 'Precio Unitario (Bs)', type: 'number', defaultValue: 0 },
    {
      name: 'unidad',
      label: 'Unidad',
      type: 'select',
      options: opcionesUnidades,
      defaultValue: opcionesUnidades[0]?.value || ''
    },
    {
      name: 'categoria',
      label: 'Categoría',
      type: 'select',
      options: opcionesCategorias,
      defaultValue: opcionesCategorias[0]?.value || ''
    },
    {
      name: 'subcategoria',
      label: 'Subcategoría',
      type: 'select',
      options: opcionesSubcategorias,
      defaultValue: opcionesSubcategorias[0]?.value || ''
    }
  ];

  const configuracionModulos = {
    items: {
      titulo: `REGISTRO DE ÍTEMS — HOJA: ${(hojaActualTrabajo || 'SIN HOJA').toUpperCase()}`,
      listaKey: 'items',
      filtrarPorHoja: true,
      campos: construirCamposItem(!modoEdicion)
    },
    movimientos: {
      titulo: `MOVIMIENTOS PEPS / FIFO — HOJA: ${(hojaActualTrabajo || 'SIN HOJA').toUpperCase()}`,
      listaKey: 'movimientos',
      filtrarPorHoja: true,
      campos: [
        {
          name: 'fecha',
          label: 'Fecha',
          type: 'date',
          defaultValue: new Date().toISOString().split('T')[0]
        },
        {
          name: 'tipo',
          label: 'Tipo de Movimiento',
          type: 'select',
          options: [
            { value: 'ENTRADA', label: 'ENTRADA (Ingreso de producto)' },
            { value: 'SALIDA', label: 'SALIDA (Salida PEPS / FIFO)' }
          ],
          defaultValue: 'ENTRADA'
        },
        {
          name: 'codigo',
          label: 'Código del Producto',
          placeholder: 'COD-01',
          defaultValue:
            filtroProducto !== 'TODOS' && metaProductos[filtroProducto]
              ? metaProductos[filtroProducto].codigo
              : ''
        },
        {
          name: 'itemNombre',
          label: 'Producto / Detalle',
          placeholder: 'Bizhub 423 Magnetic roller Separator',
          defaultValue: filtroProducto !== 'TODOS' ? filtroProducto : ''
        },
        { name: 'cantidad', label: 'Cantidad (Entero)', type: 'number', defaultValue: 1 },
        { name: 'costoUnitario', label: 'Precio Unitario (Bs)', type: 'number', defaultValue: 0 },
        { name: 'observacion', label: 'Observación / Glosa', placeholder: '' }
      ]
    },
    proveedores: {
      titulo: 'PROVEEDORES / CLIENTES / PERSONAL',
      listaKey: 'proveedores',
      filtrarPorHoja: false,
      columnas: [
        { key: 'codigo', label: 'Código' },
        { key: 'nombre', label: 'Nombre / Razón Social' },
        { key: 'contacto', label: 'Contacto / Teléfono' },
        { key: 'direccion', label: 'Dirección' },
        { key: 'ciudad', label: 'Ciudad' }
      ],
      campos: [
        { name: 'codigo', label: 'Código', placeholder: 'PRV-01' },
        { name: 'nombre', label: 'Nombre o Razón Social', placeholder: 'IMPORTADORA LOS ALAMOS S.R.L.' },
        { name: 'contacto', label: 'Contacto / Teléfono', placeholder: '71965001' },
        { name: 'direccion', label: 'Dirección', placeholder: 'Av. Principal #450' },
        { name: 'ciudad', label: 'Ciudad', placeholder: 'La Paz' }
      ]
    },
    categorias: {
      titulo: 'CATEGORÍAS DE INVENTARIO',
      listaKey: 'categorias',
      filtrarPorHoja: false,
      columnas: [
        { key: 'codigo', label: 'Código' },
        { key: 'nombre', label: 'Nombre de Categoría' }
      ],
      campos: [
        { name: 'codigo', label: 'Código', placeholder: 'CAT-04' },
        { name: 'nombre', label: 'Nombre de Categoría', placeholder: 'Tóners y Consumibles' }
      ]
    },
    subcategorias: {
      titulo: 'SUB CATEGORÍAS',
      listaKey: 'subcategorias',
      filtrarPorHoja: false,
      columnas: [
        { key: 'codigo', label: 'Código' },
        { key: 'nombre', label: 'Sub Categoría' },
        { key: 'categoria', label: 'Categoría Principal' }
      ],
      campos: [
        { name: 'codigo', label: 'Código', placeholder: 'SUB-02' },
        { name: 'nombre', label: 'Nombre Sub Categoría', placeholder: 'Monocromáticas' },
        {
          name: 'categoria',
          label: 'Categoría Principal',
          type: 'select',
          options: opcionesCategorias,
          defaultValue: opcionesCategorias[0]?.value || ''
        }
      ]
    },
    unidades: {
      titulo: 'UNIDADES DE MANEJO',
      listaKey: 'unidades',
      filtrarPorHoja: false,
      columnas: [
        { key: 'codigo', label: 'Abreviatura' },
        { key: 'nombre', label: 'Descripción Unidad' }
      ],
      campos: [
        { name: 'codigo', label: 'Abreviatura', placeholder: 'KG / CJ / UND' },
        { name: 'nombre', label: 'Descripción', placeholder: 'Unidad' }
      ]
    },
    precios: {
      titulo: `COSTOS UNITARIOS PEPS / FIFO — HOJA: ${(hojaActualTrabajo || 'SIN HOJA').toUpperCase()}`,
      listaKey: 'resumen',
      filtrarPorHoja: true
    },
    stock_minmax: {
      titulo: `RESUMEN DE SALDOS Y COSTOS — HOJA: ${(hojaActualTrabajo || 'SIN HOJA').toUpperCase()}`,
      listaKey: 'resumen',
      filtrarPorHoja: true
    }
  };

  const moduloActual = configuracionModulos[submoduloActivo] || configuracionModulos.items;
  const esModuloItems = moduloActual.listaKey === 'items';
  const esModuloKardex = moduloActual.listaKey === 'movimientos';
  const mostrarTablaResumen =
    (esModuloKardex && vistaKardex === 'resumen') || moduloActual.listaKey === 'resumen';

  // [ETIQUETA: CRUD CREATE Y UPDATE UNIVERSAL | Guarda/edita ítems, movimientos PEPS o catálogos y sincroniza]
  const handleGuardarRegistro = async (formData) => {
    if (moduloActual.filtrarPorHoja && (!tieneHojas || !hojaActualTrabajo)) {
      setCreandoHoja(true);
      mostrarAviso('Primero cree una hoja para registrar datos.');
      return;
    }

    const nuevosDatos = { ...datosBase, hojas: hojasDisponibles, hojaActiva: hojaActualTrabajo };

    if (esModuloItems) {
      const listaItems = [...todosLosItems];
      const listaMovs = [...todosLosMovimientos];
      const itemPrevio =
        modoEdicion && filaSeleccionada
          ? listaItems.find((x) => String(x.id) === String(filaSeleccionada.id)) || filaSeleccionada
          : null;

      const codLimpio =
        String(formData.codigo || '').trim() || itemPrevio?.codigo || String(itemsDeHoja.length + 1);
      const nomLimpio = String(formData.nombre || '').trim() || itemPrevio?.nombre || '';

      if (!nomLimpio) {
        mostrarAviso('Ingrese el nombre o detalle del producto.');
        return;
      }

      const cantNum =
        formData.stock !== undefined && formData.stock !== ''
          ? Math.round(Number(formData.stock) || 0)
          : Math.round(Number(itemPrevio?.stock) || 0);
      const cuNum =
        formData.precioCompra !== undefined && formData.precioCompra !== ''
          ? Number(formData.precioCompra) || 0
          : Number(itemPrevio?.precioCompra) || 0;

      let itemsActualizados;
      let movsActualizados = [...listaMovs];

      if (modoEdicion && itemPrevio) {
        itemsActualizados = listaItems.map((it) =>
          String(it.id) === String(itemPrevio.id)
            ? {
                ...it,
                codigo: codLimpio,
                nombre: nomLimpio,
                detalle: nomLimpio,
                unidad: String(formData.unidad || '').trim() || it.unidad || '',
                categoria: String(formData.categoria || '').trim() || it.categoria || '',
                subcategoria: String(formData.subcategoria || '').trim() || it.subcategoria || '',
                stock: cantNum,
                precioCompra: cuNum,
                hoja: it.hoja || hojaActualTrabajo,
                activo: estaRegistroActivo(it),
                estado: estaRegistroActivo(it) ? 'ACTIVO' : 'BAJA'
              }
            : it
        );
      } else {
        const nuevoItem = {
          id: `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          codigo: codLimpio,
          nombre: nomLimpio,
          detalle: nomLimpio,
          unidad: String(formData.unidad || '').trim(),
          categoria: String(formData.categoria || '').trim(),
          subcategoria: String(formData.subcategoria || '').trim(),
          stockInicial: 0,
          costoTotalInicial: 0,
          stock: cantNum,
          precioCompra: cuNum,
          hoja: hojaActualTrabajo,
          activo: true,
          estado: 'ACTIVO'
        };

        itemsActualizados = [...listaItems, nuevoItem];
        movsActualizados.push({
          id: `mov_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          fecha: String(formData.fecha || '').trim() || new Date().toISOString().split('T')[0],
          tipo: 'ENTRADA',
          codigo: codLimpio,
          itemNombre: nomLimpio,
          detalle: nomLimpio,
          cantidad: cantNum,
          costoUnitario: cuNum,
          costoTotal: cantNum * cuNum,
          observacion: `Registro inicial de ítem (${codLimpio})`,
          hoja: hojaActualTrabajo,
          activo: true,
          estado: 'ACTIVO'
        });
        itemsActualizados = sincronizarStockDesdeFIFO(itemsActualizados, movsActualizados);
      }

      nuevosDatos.items = itemsActualizados;
      nuevosDatos.movimientos = movsActualizados;
      await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
      setModalAbierto(false);
      setFilaSeleccionada(null);
      mostrarAviso(
        modoEdicion
          ? `Ítem "${nomLimpio}" actualizado.`
          : `Ítem "${nomLimpio}" registrado y enviado a Movimientos PEPS.`
      );
      return;
    }

    if (esModuloKardex) {
      const listaMovs = [...todosLosMovimientos];
      const idObjetivo =
        modoEdicion && filaSeleccionada ? filaSeleccionada.origenId || filaSeleccionada.id : null;
      const movPrevio = idObjetivo
        ? listaMovs.find((x) => String(x.id) === String(idObjetivo)) || filaSeleccionada
        : null;

      const prodNombre =
        String(formData.itemNombre || '').trim() ||
        String(movPrevio?.itemNombre || movPrevio?.detalle || '').trim();

      if (!prodNombre) {
        mostrarAviso('Ingrese el nombre del producto.');
        return;
      }

      const tipoRaw = String(formData.tipo || movPrevio?.tipo || 'ENTRADA').trim().toUpperCase();
      const tipoFinal = tipoRaw === 'SALIDA' ? 'SALIDA' : 'ENTRADA';
      const codigoProd =
        String(formData.codigo || '').trim() ||
        movPrevio?.codigo ||
        metaProductos[prodNombre]?.codigo ||
        '';
      const cantNum =
        formData.cantidad !== undefined && formData.cantidad !== ''
          ? Math.round(Number(formData.cantidad) || 0)
          : Math.round(Number(movPrevio?.cantidad) || 0);
      const cuNum =
        formData.costoUnitario !== undefined && formData.costoUnitario !== ''
          ? Number(formData.costoUnitario) || 0
          : obtenerCostoUnitarioMov(movPrevio);

      const estadoPrevioActivo = movPrevio ? estaRegistroActivo(movPrevio) : true;
      const movObj = {
        ...(movPrevio || {}),
        fecha: String(formData.fecha || '').trim() || movPrevio?.fecha || new Date().toISOString().split('T')[0],
        tipo: tipoFinal,
        codigo: codigoProd,
        itemNombre: prodNombre,
        detalle: prodNombre,
        cantidad: cantNum,
        costoUnitario: cuNum,
        costoTotal: cantNum * cuNum,
        observacion: formData.observacion !== undefined ? formData.observacion : movPrevio?.observacion || '',
        hoja: movPrevio?.hoja || hojaActualTrabajo,
        activo: estadoPrevioActivo,
        estado: estadoPrevioActivo ? 'ACTIVO' : 'BAJA'
      };

      const movsActualizados =
        modoEdicion && idObjetivo
          ? listaMovs.map((m) => (String(m.id) === String(idObjetivo) ? { ...m, ...movObj, id: idObjetivo } : m))
          : [
              ...listaMovs,
              { ...movObj, id: `mov_${Date.now()}_${Math.floor(Math.random() * 1000)}` }
            ];

      let itemsActualizados = [...todosLosItems];
      const existeItemBase = itemsActualizados.some(
        (it) => it.hoja === hojaActualTrabajo && String(it.nombre || '').trim() === prodNombre
      );

      if (!existeItemBase) {
        itemsActualizados.push({
          id: `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          codigo: codigoProd || String(itemsActualizados.length + 1),
          nombre: prodNombre,
          detalle: prodNombre,
          unidad: '',
          categoria: '',
          subcategoria: '',
          stockInicial: 0,
          costoTotalInicial: 0,
          stock: 0,
          precioCompra: cuNum,
          hoja: hojaActualTrabajo,
          activo: true,
          estado: 'ACTIVO'
        });
      }

      nuevosDatos.movimientos = movsActualizados;
      nuevosDatos.items = sincronizarStockDesdeFIFO(itemsActualizados, movsActualizados);

      await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
      setModalAbierto(false);
      setFilaSeleccionada(null);
      mostrarAviso(`${tipoFinal} registrada en "${hojaActualTrabajo}".`);
      return;
    }

    // [ETIQUETA: CRUD CREATE/UPDATE CATÁLOGOS | Guarda/actualiza proveedores, categorías, subcategorías o unidades]
    const listaCompleta = Array.isArray(nuevosDatos[moduloActual.listaKey])
      ? [...nuevosDatos[moduloActual.listaKey]]
      : [];

    const listaActualizada =
      modoEdicion && filaSeleccionada
        ? listaCompleta.map((reg) =>
            String(reg.id) === String(filaSeleccionada.id)
              ? {
                  ...reg,
                  ...formData,
                  activo: estaRegistroActivo(reg),
                  estado: estaRegistroActivo(reg) ? 'ACTIVO' : 'BAJA'
                }
              : reg
          )
        : [
            ...listaCompleta,
            {
              ...formData,
              id: `${moduloActual.listaKey}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
              activo: true,
              estado: 'ACTIVO'
            }
          ];

    nuevosDatos[moduloActual.listaKey] = listaActualizada;
    await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
    setModalAbierto(false);
    setFilaSeleccionada(null);
    mostrarAviso('Registro guardado.');
  };

  // [ETIQUETA: ACTIVAR / DESACTIVAR REGISTRO | Mantiene datos guardados en gris y los excluye/incluye en reportes y FIFO]
  const handleCambiarEstadoRegistro = async (activar) => {
    if (!filaSeleccionada) return;
    if (!esAdmin) {
      mostrarAviso('Permiso denegado: solo ADMIN puede activar o desactivar registros.');
      return;
    }

    const nuevosDatos = { ...datosBase, hojas: hojasDisponibles, hojaActiva: hojaActualTrabajo };
    const nuevoEstado = activar ? 'ACTIVO' : 'BAJA';

    if (esModuloKardex) {
      const idObjetivo = filaSeleccionada.origenId || filaSeleccionada.id;
      const movsActualizados = todosLosMovimientos.map((m) =>
        String(m.id) === String(idObjetivo)
          ? { ...m, activo: Boolean(activar), estado: nuevoEstado, estadoRegistro: nuevoEstado }
          : m
      );
      nuevosDatos.movimientos = movsActualizados;
      nuevosDatos.items = sincronizarStockDesdeFIFO(todosLosItems, movsActualizados);
      await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
      setFilaSeleccionada({
        ...filaSeleccionada,
        id: idObjetivo,
        origenId: idObjetivo,
        activo: Boolean(activar),
        estado: nuevoEstado
      });
      mostrarAviso(
        activar
          ? 'Movimiento activado: vuelve a aparecer en movimientos y reportes.'
          : 'Movimiento desactivado: queda en gris y no sale en movimientos activos ni al imprimir.'
      );
      return;
    }

    if (esModuloItems) {
      const itemTarget = todosLosItems.find(
        (it) => String(it.id) === String(filaSeleccionada.id)
      );
      const nombreTarget = String(itemTarget?.nombre || filaSeleccionada.nombre || '')
        .trim()
        .toLowerCase();

      const itemsActualizados = todosLosItems.map((it) =>
        String(it.id) === String(filaSeleccionada.id)
          ? { ...it, activo: Boolean(activar), estado: nuevoEstado, estadoRegistro: nuevoEstado }
          : it
      );

      const movsActualizados = nombreTarget
        ? todosLosMovimientos.map((m) =>
            m.hoja === hojaActualTrabajo &&
            String(m.itemNombre || m.detalle || '')
              .trim()
              .toLowerCase() === nombreTarget
              ? { ...m, activo: Boolean(activar), estado: nuevoEstado, estadoRegistro: nuevoEstado }
              : m
          )
        : todosLosMovimientos;

      nuevosDatos.movimientos = movsActualizados;
      nuevosDatos.items = sincronizarStockDesdeFIFO(itemsActualizados, movsActualizados);
      await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
      setFilaSeleccionada({ ...filaSeleccionada, activo: Boolean(activar), estado: nuevoEstado });
      mostrarAviso(
        activar
          ? 'Ítem activado: vuelven a aparecer sus datos.'
          : 'Ítem desactivado: queda en gris sin borrarse y no sale al imprimir.'
      );
      return;
    }

    const listaKey = moduloActual.listaKey;
    const listaActual = Array.isArray(nuevosDatos[listaKey]) ? nuevosDatos[listaKey] : [];
    nuevosDatos[listaKey] = listaActual.map((reg) =>
      String(reg.id) === String(filaSeleccionada.id)
        ? { ...reg, activo: Boolean(activar), estado: nuevoEstado, estadoRegistro: nuevoEstado }
        : reg
    );
    await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
    setFilaSeleccionada({ ...filaSeleccionada, activo: Boolean(activar), estado: nuevoEstado });
    mostrarAviso(activar ? 'Registro activado.' : 'Registro desactivado (en gris).');
  };

  // [ETIQUETA: BORRADO UNO A UNO AL ELIMINAR | Elimina solo el registro seleccionado sin borrar otros por error]
  const handleEliminar = async () => {
    if (!filaSeleccionada) return;
    if (!esAdmin) {
      mostrarAviso('Permiso denegado: solo el rol ADMIN puede eliminar registros.');
      return;
    }

    const nuevosDatos = { ...datosBase, hojas: hojasDisponibles, hojaActiva: hojaActualTrabajo };

    if (esModuloItems) {
      const objetivo = todosLosItems.find((it) => String(it.id) === String(filaSeleccionada.id));
      const itemsFiltrados = todosLosItems.filter(
        (it) => String(it.id) !== String(filaSeleccionada.id)
      );
      const nombreEliminado = String(objetivo?.nombre || filaSeleccionada.nombre || '')
        .trim()
        .toLowerCase();
      const existeOtroIgual = itemsFiltrados.some(
        (it) =>
          it.hoja === hojaActualTrabajo &&
          String(it.nombre || '').trim().toLowerCase() === nombreEliminado
      );
      const movsFiltrados =
        nombreEliminado && !existeOtroIgual
          ? todosLosMovimientos.filter(
              (m) =>
                !(
                  m.hoja === hojaActualTrabajo &&
                  String(m.itemNombre || m.detalle || '')
                    .trim()
                    .toLowerCase() === nombreEliminado
                )
            )
          : todosLosMovimientos;

      nuevosDatos.movimientos = movsFiltrados;
      nuevosDatos.items = sincronizarStockDesdeFIFO(itemsFiltrados, movsFiltrados);
      await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
      setFilaSeleccionada(null);
      mostrarAviso('Ítem eliminado uno a uno.');
      return;
    }

    if (esModuloKardex) {
      const idObjetivo = filaSeleccionada.origenId || filaSeleccionada.id;
      const movsFiltrados = todosLosMovimientos.filter(
        (m) => String(m.id) !== String(idObjetivo)
      );
      nuevosDatos.movimientos = movsFiltrados;
      nuevosDatos.items = sincronizarStockDesdeFIFO(todosLosItems, movsFiltrados);
      await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
      setFilaSeleccionada(null);
      if (filtroProducto !== 'TODOS' && filaSeleccionada.producto === filtroProducto) {
        setFiltroProducto('TODOS');
      }
      mostrarAviso('Movimiento eliminado uno a uno y saldos PEPS actualizados.');
      return;
    }

    const listaCompleta = Array.isArray(nuevosDatos[moduloActual.listaKey])
      ? nuevosDatos[moduloActual.listaKey]
      : [];
    nuevosDatos[moduloActual.listaKey] = listaCompleta.filter(
      (reg) => String(reg.id) !== String(filaSeleccionada.id)
    );
    await onActualizarInventario({ ...inventarioActivo, datos: nuevosDatos });
    setFilaSeleccionada(null);
    mostrarAviso('Registro eliminado uno a uno.');
  };

  // [ETIQUETA: PREPARACIÓN DE DATOS PARA EDICIÓN Y TABLAS | Mapea fila seleccionada al modal]
  const registrosCatalogo =
    !esModuloItems && !esModuloKardex && moduloActual.listaKey !== 'resumen'
      ? Array.isArray(datosBase[moduloActual.listaKey])
        ? datosBase[moduloActual.listaKey]
        : []
      : [];

  const datosInicialesModal = (() => {
    if (!modoEdicion || !filaSeleccionada) return null;
    if (esModuloKardex) {
      const idObjetivo = filaSeleccionada.origenId || filaSeleccionada.id;
      const baseMov =
        todosLosMovimientos.find((m) => String(m.id) === String(idObjetivo)) || filaSeleccionada;
      const cuCalculado = obtenerCostoUnitarioMov(baseMov);
      return {
        ...baseMov,
        fecha: baseMov.fecha || filaSeleccionada.fecha || '',
        tipo: baseMov.tipo || (Number(filaSeleccionada.cantSalida) > 0 ? 'SALIDA' : 'ENTRADA'),
        codigo: baseMov.codigo || filaSeleccionada.codigo || '',
        itemNombre: baseMov.itemNombre || filaSeleccionada.detalle || filaSeleccionada.producto || '',
        cantidad:
          baseMov.cantidad !== undefined && baseMov.cantidad !== ''
            ? baseMov.cantidad
            : Number(filaSeleccionada.cantEntrada) > 0
              ? filaSeleccionada.cantEntrada
              : filaSeleccionada.cantSalida || 0,
        costoUnitario: cuCalculado > 0 ? cuCalculado : Number(filaSeleccionada.cu) || 0,
        observacion: baseMov.observacion || filaSeleccionada.observacion || ''
      };
    }

    if (esModuloItems) {
      const baseItem =
        todosLosItems.find((it) => String(it.id) === String(filaSeleccionada.id)) || filaSeleccionada;
      return {
        ...baseItem,
        codigo: baseItem.codigo || '',
        nombre: baseItem.nombre || '',
        stock: baseItem.stock ?? 0,
        precioCompra: baseItem.precioCompra ?? 0,
        unidad: baseItem.unidad || '',
        categoria: baseItem.categoria || '',
        subcategoria: baseItem.subcategoria || ''
      };
    }

    return filaSeleccionada;
  })();

  const totalFilasVisiblesKardex =
    filasActivasFiltradas.length + filasDesactivadasFiltradas.length;

  const filasVacias = Array.from({
    length: Math.max(
      0,
      8 -
        (esModuloItems
          ? itemsDeHoja.length
          : vistaKardex === 'producto'
            ? totalFilasVisiblesKardex
            : resumenLista.length)
    )
  });

  // [ETIQUETA: RENDERIZADO UI DASHBOARD | Sidebar, pestañas de hojas, KPIs, botones CRUD, tablas y ModalEditar]
  return (
    <div className="flex min-h-[calc(100vh-5.5rem)] bg-white">
      <Sidebar
        submoduloActivo={submoduloActivo}
        setSubmoduloActivo={(id) => {
          setSubmoduloActivo(id);
          setFilaSeleccionada(null);
        }}
      />

      <main className="flex-1 p-4 md:p-6 overflow-x-auto">
        <div className="mb-4 bg-slate-100 border border-slate-300 p-2 flex flex-wrap items-center gap-1.5 no-print">
          <span className="text-xs font-bold text-[#0a192f] uppercase px-2 flex items-center space-x-1">
            <FileSpreadsheet className="w-4 h-4 text-blue-800" />
            <span>Hojas del Inventario:</span>
          </span>

          {hojasDisponibles.map((hoja) => {
            const activa = hoja === hojaActualTrabajo;
            return (
              <div
                key={hoja}
                className={`flex items-center border ${
                  activa
                    ? 'bg-[#0a192f] text-white border-[#0a192f] shadow-sm'
                    : 'bg-white text-[#0a192f] border-slate-300 hover:bg-blue-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSeleccionarHoja(hoja)}
                  className="px-3 py-1.5 text-xs font-bold"
                >
                  {hoja}
                </button>
                {esAdmin && (
                  <button
                    type="button"
                    onClick={() => handleEliminarHoja(hoja)}
                    title={`Eliminar hoja ${hoja}`}
                    className={`pr-2 pl-1 py-1.5 text-xs font-bold transition ${
                      activa ? 'text-red-300 hover:text-red-100' : 'text-slate-400 hover:text-red-600'
                    }`}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}

          {creandoHoja ? (
            <form onSubmit={handleAgregarHoja} className="flex items-center space-x-1 ml-1">
              <input
                type="text"
                value={nombreNuevaHoja}
                onChange={(e) => setNombreNuevaHoja(e.target.value)}
                placeholder="Nombre de nueva hoja..."
                autoFocus
                className="border border-[#0a192f] bg-white px-2 py-1 text-xs focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 bg-green-700 text-white text-xs font-bold hover:bg-green-800"
              >
                Crear Nueva Hoja
              </button>
              {tieneHojas && (
                <button
                  type="button"
                  onClick={() => {
                    setCreandoHoja(false);
                    setNombreNuevaHoja('');
                  }}
                  className="px-2.5 py-1 bg-slate-400 text-white text-xs font-bold"
                >
                  X
                </button>
              )}
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setCreandoHoja(true)}
              className="px-2.5 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white flex items-center space-x-1 ml-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Crear Nueva Hoja</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 no-print">
          <div className="border border-slate-300 bg-slate-50 px-4 py-2.5 flex justify-between items-center">
            <span className="text-xs font-bold uppercase text-slate-600">
              Saldo Unidades ({hojaActualTrabajo || 'Sin hoja'})
            </span>
            <span className="text-base font-bold text-[#0a192f]">{fmtDecimal(sumaUnidadesStock)}</span>
          </div>
          <div className="border border-slate-300 bg-slate-50 px-4 py-2.5 flex justify-between items-center">
            <span className="text-xs font-bold uppercase text-slate-600">
              Saldo Costo Bs ({hojaActualTrabajo || 'Sin hoja'})
            </span>
            <span className="text-base font-bold text-blue-800">{fmtDecimal(sumaValorBs)} Bs</span>
          </div>
          <div className="border border-slate-300 bg-slate-50 px-4 py-2.5 flex justify-between items-center">
            <span className="text-xs font-bold uppercase text-slate-600">
              Valor en $us (T/C {tc})
            </span>
            <span className="text-base font-bold text-[#0a192f]">{fmtDecimal(sumaValorSus)} $us</span>
          </div>
        </div>

        <div className="border-2 border-[#0a192f] bg-white shadow-md">
          <div className="bg-[#0a192f] text-white px-4 py-2 flex flex-wrap justify-between items-center gap-2 no-print">
            <span className="text-xs font-bold uppercase tracking-wider">{moduloActual.titulo}</span>
            {notificacion && (
              <span className="text-xs bg-green-600 text-white px-2.5 py-0.5 rounded flex items-center space-x-1">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{notificacion}</span>
              </span>
            )}
          </div>

          <div className="bg-slate-100 border-b border-slate-300 px-3 py-2 flex flex-wrap items-center justify-between gap-2 no-print">
            {/* [ETIQUETA: BARRA DE ACCIONES CRUD | Botones Adicionar, Editar, Activar, Desactivar y Eliminar] */}
            <div className="flex flex-wrap items-center gap-2">
              {moduloActual.listaKey !== 'resumen' && (
                <button
                  type="button"
                  onClick={() => {
                    if (moduloActual.filtrarPorHoja && (!tieneHojas || !hojaActualTrabajo)) {
                      setCreandoHoja(true);
                      mostrarAviso('Primero cree una hoja para registrar datos.');
                      return;
                    }
                    setModoEdicion(false);
                    setModalAbierto(true);
                  }}
                  className="px-3 py-1.5 bg-white border border-slate-400 hover:bg-[#0a192f] hover:text-white text-[#0a192f] text-xs font-bold flex items-center space-x-1.5 transition"
                >
                  <Plus className="w-4 h-4 text-green-600" />
                  <span>Adicionar</span>
                </button>
              )}

              {moduloActual.listaKey !== 'resumen' && (
                <button
                  type="button"
                  onClick={() => {
                    if (!filaSeleccionada) return;
                    setModoEdicion(true);
                    setModalAbierto(true);
                  }}
                  disabled={!filaSeleccionada}
                  className="px-3 py-1.5 bg-white border border-slate-400 hover:bg-[#0a192f] hover:text-white text-[#0a192f] text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-40"
                >
                  <Edit className="w-4 h-4 text-blue-600" />
                  <span>Editar</span>
                </button>
              )}

              {moduloActual.listaKey !== 'resumen' && esAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => handleCambiarEstadoRegistro(true)}
                    disabled={!filaSeleccionada}
                    className="px-3 py-1.5 bg-white border border-slate-400 hover:bg-emerald-700 hover:text-white text-[#0a192f] text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-40"
                  >
                    <RotateCcw className="w-4 h-4 text-emerald-600" />
                    <span>Activar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCambiarEstadoRegistro(false)}
                    disabled={!filaSeleccionada}
                    className="px-3 py-1.5 bg-white border border-slate-400 hover:bg-amber-600 hover:text-white text-[#0a192f] text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-40"
                  >
                    <Power className="w-4 h-4 text-amber-600" />
                    <span>Desactivar</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleEliminar}
                    disabled={!filaSeleccionada}
                    className="px-3 py-1.5 bg-white border border-slate-400 hover:bg-red-700 hover:text-white text-[#0a192f] text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                    <span>Eliminar</span>
                  </button>
                </>
              )}
            </div>

            {esModuloKardex && tieneHojas && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVistaKardex('producto')}
                  className={`px-3 py-1.5 text-xs font-bold border flex items-center space-x-1 ${
                    vistaKardex === 'producto'
                      ? 'bg-[#0a192f] text-white border-[#0a192f]'
                      : 'bg-white text-[#0a192f] border-slate-400 hover:bg-blue-50'
                  }`}
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                  <span>Por Producto (PEPS)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVistaKardex('resumen')}
                  className={`px-3 py-1.5 text-xs font-bold border flex items-center space-x-1 ${
                    vistaKardex === 'resumen'
                      ? 'bg-[#0a192f] text-white border-[#0a192f]'
                      : 'bg-white text-[#0a192f] border-slate-400 hover:bg-blue-50'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Resumen General</span>
                </button>
                {vistaKardex === 'producto' && (
                  <select
                    value={filtroProducto}
                    onChange={(e) => setFiltroProducto(e.target.value)}
                    className="border border-slate-400 bg-white px-2 py-1.5 text-xs font-bold text-[#0a192f]"
                  >
                    <option value="TODOS">Todos los productos</option>
                    {productosUnicos.map((prod) => (
                      <option key={prod} value={prod}>
                        {prod}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {moduloActual.filtrarPorHoja && !tieneHojas ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-bold text-[#0a192f]">
                Este inventario aún no tiene hojas creadas.
              </p>
              <p className="text-xs text-slate-600">
                Escriba el nombre de su hoja arriba y haga clic en <strong>Crear Nueva Hoja</strong> para comenzar.
              </p>
            </div>
          ) : esModuloItems ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#112240] text-white">
                    <th className="py-2 px-2 border-r border-blue-900 w-10 text-center">#</th>
                    <th className="py-2 px-3 text-left font-semibold border-r border-blue-900">Código</th>
                    <th className="py-2 px-3 text-left font-semibold border-r border-blue-900">Nombre / Detalle</th>
                    <th className="py-2 px-3 text-right font-semibold border-r border-blue-900">Cantidad / Stock</th>
                    <th className="py-2 px-3 text-right font-semibold border-r border-blue-900">Precio Unit. (Bs)</th>
                    <th className="py-2 px-3 text-left font-semibold border-r border-blue-900">Unidad</th>
                    <th className="py-2 px-3 text-left font-semibold border-r border-blue-900">Categoría</th>
                    <th className="py-2 px-3 text-left font-semibold">Subcategoría</th>
                  </tr>
                </thead>
                <tbody>
                  {itemsDeHoja.map((it, idx) => {
                    const isSelected = String(filaSeleccionada?.id) === String(it.id);
                    const inactivo = !estaRegistroActivo(it);
                    return (
                      /* [ETIQUETA: FILA ÍTEM DESACTIVADO EN GRIS | Se mantiene en gris al desactivar y vuelve normal al activar] */
                      <tr
                        key={it.id}
                        onClick={() => setFilaSeleccionada(it)}
                        className={`cursor-pointer border-b border-slate-200 ${
                          isSelected
                            ? 'bg-blue-700 text-white font-semibold'
                            : inactivo
                              ? 'bg-slate-200 text-slate-400 hover:bg-slate-300 no-print'
                              : 'hover:bg-blue-50 text-slate-800'
                        }`}
                      >
                        <td className="py-1.5 px-2 text-center border-r border-slate-300 bg-slate-100 text-slate-700 font-mono">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-3 border-r border-slate-300 font-mono">{it.codigo || '0'}</td>
                        <td className="py-1.5 px-3 border-r border-slate-300">{it.nombre || ''}</td>
                        <td className="py-1.5 px-3 text-right border-r border-slate-300 font-mono font-bold">
                          {fmtEntero(it.stock)}
                        </td>
                        <td className="py-1.5 px-3 text-right border-r border-slate-300 font-mono">
                          {fmtDecimal(it.precioCompra)}
                        </td>
                        <td className="py-1.5 px-3 border-r border-slate-300">{it.unidad || '0'}</td>
                        <td className="py-1.5 px-3 border-r border-slate-300">{it.categoria || '0'}</td>
                        <td className="py-1.5 px-3">{it.subcategoria || '0'}</td>
                      </tr>
                    );
                  })}

                  {filasVacias.map((_, idx) => (
                    <tr key={`empty-items-${idx}`} className="border-b border-slate-200 h-7">
                      <td className="border-r border-slate-200 bg-slate-50" />
                      <td className="border-r border-slate-200 px-3" />
                      <td className="border-r border-slate-200 px-3" />
                      <td className="border-r border-slate-200 px-3" />
                      <td className="border-r border-slate-200 px-3" />
                      <td className="border-r border-slate-200 px-3" />
                      <td className="border-r border-slate-200 px-3" />
                      <td className="px-3" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : esModuloKardex && vistaKardex === 'producto' ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-200 text-[#0a192f] border-b border-slate-400">
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 w-10 text-center font-bold">N°</th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-left font-bold">FECHA</th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-left font-bold">CÓDIGO</th>
                    <th rowSpan="2" className="py-2 px-3 border border-slate-400 text-left font-bold">DETALLE</th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-right font-bold">C/U</th>
                    <th colSpan="3" className="py-1.5 px-2 border border-slate-400 text-center font-bold">CANTIDAD</th>
                    <th colSpan="3" className="py-1.5 px-2 border border-slate-400 text-center font-bold">COSTO EN BOLIVIANOS</th>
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
                  {filasActivasFiltradas.map((fila) => {
                    const isSelected = String(filaSeleccionada?.id) === String(fila.id);
                    return (
                      <tr
                        key={fila.id}
                        onClick={() => setFilaSeleccionada(fila)}
                        className={`cursor-pointer border-b border-slate-300 ${
                          isSelected
                            ? 'bg-blue-700 text-white font-semibold'
                            : 'hover:bg-blue-50 text-slate-900'
                        }`}
                      >
                        <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono">{fila.nro || ''}</td>
                        <td className="py-1.5 px-2 border-r border-slate-300 font-mono">{fila.fecha || '0'}</td>
                        <td className="py-1.5 px-2 border-r border-slate-300 font-mono">{fila.codigo || '0'}</td>
                        <td className="py-1.5 px-3 border-r border-slate-300">{fila.detalle || ''}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(fila.cu)}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtEntero(fila.cantEntrada)}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtEntero(fila.cantSalida)}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono font-bold">{fmtDecimal(fila.cantSaldo)}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(fila.costoEntrada)}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(fila.costoSalida)}</td>
                        <td className="py-1.5 px-2 text-right font-mono font-bold">{fmtDecimal(fila.costoSaldo)}</td>
                      </tr>
                    );
                  })}

                  {/* [ETIQUETA: MOVIMIENTOS DESACTIVADOS EN GRIS | Se mantienen en gris sin calcular PEPS ni salir al imprimir] */}
                  {filasDesactivadasFiltradas.map((mov) => {
                    const isSelected =
                      String(filaSeleccionada?.origenId || filaSeleccionada?.id) === String(mov.id);
                    const esEntrada = String(mov.tipo || 'ENTRADA').toUpperCase() === 'ENTRADA';
                    const cantMov = Math.round(Number(mov.cantidad) || 0);
                    const cuMov = obtenerCostoUnitarioMov(mov);
                    const costoMov = cantMov * cuMov;
                    return (
                      <tr
                        key={`inactivo_${mov.id}`}
                        onClick={() =>
                          setFilaSeleccionada({
                            ...mov,
                            origenId: mov.id,
                            producto: mov.itemNombre || mov.detalle || '',
                            detalle: mov.itemNombre || mov.detalle || ''
                          })
                        }
                        className={`cursor-pointer border-b border-slate-300 no-print ${
                          isSelected
                            ? 'bg-blue-700 text-white font-semibold'
                            : 'bg-slate-200 text-slate-400 hover:bg-slate-300'
                        }`}
                      >
                        <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono" />
                        <td className="py-1.5 px-2 border-r border-slate-300 font-mono">{mov.fecha || '0'}</td>
                        <td className="py-1.5 px-2 border-r border-slate-300 font-mono">{mov.codigo || '0'}</td>
                        <td className="py-1.5 px-3 border-r border-slate-300">{mov.itemNombre || mov.detalle || ''}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(cuMov)}</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {esEntrada ? fmtEntero(cantMov) : '0'}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {!esEntrada ? fmtEntero(cantMov) : '0'}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">—</td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {esEntrada ? fmtDecimal(costoMov) : '0,00'}
                        </td>
                        <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">
                          {!esEntrada ? fmtDecimal(costoMov) : '0,00'}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono">—</td>
                      </tr>
                    );
                  })}

                  {filasVacias.map((_, idx) => (
                    <tr key={`empty-fifo-${idx}`} className="border-b border-slate-200 h-7">
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td className="border-r border-slate-200" />
                      <td />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : mostrarTablaResumen ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-200 text-[#0a192f] border-b border-slate-400">
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 w-10 text-center font-bold">N°</th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-left font-bold">FECHA</th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-left font-bold">CÓDIGO</th>
                    <th rowSpan="2" className="py-2 px-3 border border-slate-400 text-left font-bold">DETALLE</th>
                    <th rowSpan="2" className="py-2 px-2 border border-slate-400 text-right font-bold">C/U</th>
                    <th colSpan="3" className="py-1.5 px-2 border border-slate-400 text-center font-bold">CANTIDAD</th>
                    <th colSpan="3" className="py-1.5 px-2 border border-slate-400 text-center font-bold">BOLIVIANOS</th>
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
                  {resumenLista.map((res) => (
                    <tr key={res.detalle} className="border-b border-slate-300 hover:bg-blue-50 text-slate-900">
                      <td className="py-1.5 px-2 text-center border-r border-slate-300 font-mono">{res.nro}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-mono">{res.fecha || '0'}</td>
                      <td className="py-1.5 px-2 border-r border-slate-300 font-mono">{res.codigo || '0'}</td>
                      <td className="py-1.5 px-3 border-r border-slate-300">{res.detalle}</td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(res.cu)}</td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono font-bold">{fmtEntero(res.cantEntrada)}</td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtEntero(res.cantSalida)}</td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono font-bold">{fmtDecimal(res.cantSaldo)}</td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(res.costoEntrada)}</td>
                      <td className="py-1.5 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(res.costoSalida)}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold">{fmtDecimal(res.costoSaldo)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold text-[#0a192f] border-t-2 border-slate-400">
                    <td colSpan="4" className="py-2 px-3 text-center border-r border-slate-300 uppercase">TOTALES</td>
                    <td className="py-2 px-2 border-r border-slate-300 text-right font-mono">0,00</td>
                    <td className="py-2 px-2 text-right border-r border-slate-300 font-mono">{fmtEntero(kardexCalculado.totales.cantEntrada)}</td>
                    <td className="py-2 px-2 text-right border-r border-slate-300 font-mono">{fmtEntero(kardexCalculado.totales.cantSalida)}</td>
                    <td className="py-2 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(kardexCalculado.totales.cantSaldo)}</td>
                    <td className="py-2 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(kardexCalculado.totales.costoEntrada)}</td>
                    <td className="py-2 px-2 text-right border-r border-slate-300 font-mono">{fmtDecimal(kardexCalculado.totales.costoSalida)}</td>
                    <td className="py-2 px-2 text-right font-mono">{fmtDecimal(kardexCalculado.totales.costoSaldo)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#112240] text-white">
                    <th className="py-2 px-2 border-r border-blue-900 w-10 text-center">#</th>
                    {(moduloActual.columnas || []).map((col) => (
                      <th key={col.key} className="py-2 px-3 text-left font-semibold border-r border-blue-900">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {registrosCatalogo.map((reg, idx) => {
                    const isSelected = String(filaSeleccionada?.id) === String(reg.id);
                    const inactivo = !estaRegistroActivo(reg);
                    return (
                      <tr
                        key={reg.id}
                        onClick={() => setFilaSeleccionada(reg)}
                        className={`cursor-pointer border-b border-slate-200 ${
                          isSelected
                            ? 'bg-blue-700 text-white font-semibold'
                            : inactivo
                              ? 'bg-slate-200 text-slate-400 hover:bg-slate-300 no-print'
                              : 'hover:bg-blue-50 text-slate-800'
                        }`}
                      >
                        <td className="py-1.5 px-2 text-center border-r border-slate-300 bg-slate-100 text-slate-700 font-mono">
                          {idx + 1}
                        </td>
                        {(moduloActual.columnas || []).map((col) => (
                          <td key={col.key} className="py-1.5 px-3 border-r border-slate-300">
                            {reg[col.key] || '0'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <ModalEditar
        abierto={modalAbierto}
        titulo={
          modoEdicion
            ? `Editar (${hojaActualTrabajo})`
            : esModuloItems
              ? `Nuevo Ítem — Hoja: ${hojaActualTrabajo}`
              : `Nuevo Movimiento PEPS — Hoja: ${hojaActualTrabajo}`
        }
        campos={moduloActual.campos || []}
        datosIniciales={datosInicialesModal}
        onCerrar={() => setModalAbierto(false)}
        onGuardar={handleGuardarRegistro}
      />
    </div>
  );
}