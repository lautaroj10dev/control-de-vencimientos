/* ===================================================================
   CONTROL DE VENCIMIENTOS - app.js
   Proyecto académico de JavaScript vanilla.

   Flujo general:
   1. Al cargar la página, se intenta leer la lista de productos desde
      localStorage (persistencia entre recargas).
   2. Si no hay nada guardado todavía, se obtienen los productos
      iniciales desde data/productos.json mediante Fetch API y se
      guardan en localStorage.
   3. A partir de ahí, cada alta o baja de productos actualiza tanto
      el array en memoria como localStorage.
=================================================================== */

const CLAVE_LOCALSTORAGE = "controlVencimientos_productos";

// Días restantes a partir de los cuales un producto se considera
// "Próximo a vencer" en la tabla (incluye ese valor y menos).
const DIAS_LIMITE_PROXIMO = 6;

// La alerta emergente (SweetAlert2) se dispara solo cuando faltan
// EXACTAMENTE esta cantidad de días, ni más ni menos.
const DIAS_PARA_ALERTA = 7;

// Array principal de productos en memoria. Se completa con fetch() o localStorage.
let productos = [];

// Filtro de estado actualmente seleccionado ("todos", "vigente", "proximo", "vencido").
let filtroActivo = "todos";

// Texto de búsqueda actual.
let textoBusqueda = "";

// Guarda los códigos UPC de productos ya notificados en esta sesión,
// para no repetir la misma alerta cada vez que se renderiza la tabla.
const productosYaNotificados = new Set();

/* ===================================================================
   INICIALIZACIÓN
=================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  inicializarAplicacion();
  configurarEventos();
});

async function inicializarAplicacion() {
  const productosGuardados = obtenerProductosDeLocalStorage();

  if (productosGuardados) {
    productos = productosGuardados;
    renderizarTodo();
    return;
  }

  try {
    const respuesta = await fetch("./data/productos.json");

    if (!respuesta.ok) {
      throw new Error("No se pudo obtener el archivo de productos.");
    }

    const productosIniciales = await respuesta.json();
    productos = productosIniciales;
    guardarProductosEnLocalStorage();
    renderizarTodo();
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Error al cargar los productos",
      text: "No se pudieron cargar los datos iniciales. Verificá que el archivo data/productos.json exista.",
    });
  }
}

function configurarEventos() {
  const formulario = document.getElementById("formProducto");
  formulario.addEventListener("submit", manejarRegistroProducto);

  const buscador = document.getElementById("buscador");
  buscador.addEventListener("input", (evento) => {
    textoBusqueda = evento.target.value.trim().toLowerCase();
    renderizarTabla();
  });

  const botonesFiltro = document.querySelectorAll(".boton-filtro");
  botonesFiltro.forEach((boton) => {
    boton.addEventListener("click", () => {
      filtroActivo = boton.dataset.filtro;

      botonesFiltro.forEach((b) => b.classList.remove("boton-filtro--activo"));
      boton.classList.add("boton-filtro--activo");

      renderizarTabla();
    });
  });

  // Delegación de eventos para los botones "Eliminar" de la tabla.
  const cuerpoTabla = document.getElementById("cuerpoTabla");
  cuerpoTabla.addEventListener("click", (evento) => {
    const botonEliminar = evento.target.closest(".boton--eliminar");
    if (!botonEliminar) return;

    const upcAEliminar = botonEliminar.dataset.upc;
    confirmarEliminacion(upcAEliminar);
  });
}

/* ===================================================================
   PERSISTENCIA (localStorage)
=================================================================== */

function obtenerProductosDeLocalStorage() {
  try {
    const datos = localStorage.getItem(CLAVE_LOCALSTORAGE);
    return datos ? JSON.parse(datos) : null;
  } catch (error) {
    // Algunos navegadores bloquean localStorage al abrir el archivo con
    // doble clic (protocolo file://). En ese caso seguimos funcionando
    // solo con datos en memoria, sin persistencia entre recargas.
    return null;
  }
}

function guardarProductosEnLocalStorage() {
  try {
    localStorage.setItem(CLAVE_LOCALSTORAGE, JSON.stringify(productos));
  } catch (error) {
    // Si el navegador bloquea la escritura (ver comentario de arriba),
    // la app sigue funcionando en memoria; simplemente no persiste.
  }
}

/* ===================================================================
   CÁLCULO DE FECHAS Y ESTADOS
=================================================================== */

// Recibe una fecha de vencimiento (string "YYYY-MM-DD") y devuelve
// la cantidad de días restantes hasta esa fecha (puede ser negativa).
function calcularDiasRestantes(fechaVencimiento) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const fechaVenc = new Date(fechaVencimiento + "T00:00:00");

  const milisegundosPorDia = 1000 * 60 * 60 * 24;
  const diferencia = fechaVenc.getTime() - hoy.getTime();

  return Math.round(diferencia / milisegundosPorDia);
}

// Determina el estado textual y una clase CSS según los días restantes.
function determinarEstado(diasRestantes) {
  if (diasRestantes < 0) {
    return { texto: "Vencido", clase: "estado--vencido" };
  }

  if (diasRestantes === 0) {
    return { texto: "Vence hoy", clase: "estado--hoy" };
  }

  if (diasRestantes <= DIAS_LIMITE_PROXIMO) {
    return { texto: "Próximo a vencer", clase: "estado--proximo" };
  }

  return { texto: "Vigente", clase: "estado--vigente" };
}

function formatearFecha(fechaVencimiento) {
  const [anio, mes, dia] = fechaVencimiento.split("-");
  return `${dia}/${mes}/${anio}`;
}

/* ===================================================================
   REGISTRO DE PRODUCTOS
=================================================================== */

function manejarRegistroProducto(evento) {
  evento.preventDefault();

  limpiarErrores();

  const nombre = document.getElementById("nombre").value.trim();
  const codigoUPC = document.getElementById("codigoUPC").value.trim();
  const cantidadTexto = document.getElementById("cantidad").value.trim();
  const fechaVencimiento = document.getElementById("fechaVencimiento").value;
  const sector = document.getElementById("sector").value;

  const datosValidos = validarFormulario({ nombre, codigoUPC, cantidadTexto, fechaVencimiento, sector });
  if (!datosValidos) return;

  const cantidad = Number(cantidadTexto);

  if (productos.some((producto) => producto.codigoUPC === codigoUPC)) {
    Swal.fire({
      icon: "warning",
      title: "Código UPC duplicado",
      text: "El código UPC ya está registrado.",
    });
    return;
  }

  const nuevoProducto = {
    id: generarNuevoId(),
    nombre,
    codigoUPC,
    cantidad,
    fechaVencimiento,
    sector,
  };

  productos.push(nuevoProducto);
  guardarProductosEnLocalStorage();

  document.getElementById("formProducto").reset();

  renderizarTodo();

  Swal.fire({
    icon: "success",
    title: "Producto registrado",
    text: `"${nombre}" se agregó correctamente.`,
    timer: 1800,
    showConfirmButton: false,
  });
}

function generarNuevoId() {
  if (productos.length === 0) return 1;
  const idsExistentes = productos.map((producto) => producto.id);
  return Math.max(...idsExistentes) + 1;
}

/* ===================================================================
   VALIDACIÓN DEL FORMULARIO
=================================================================== */

function validarFormulario({ nombre, codigoUPC, cantidadTexto, fechaVencimiento, sector }) {
  let esValido = true;

  if (nombre === "") {
    mostrarErrorCampo("errorNombre", "El nombre del producto es obligatorio.");
    esValido = false;
  }

  if (codigoUPC === "") {
    mostrarErrorCampo("errorUPC", "El código UPC es obligatorio.");
    esValido = false;
  } else if (!/^\d+$/.test(codigoUPC)) {
    mostrarErrorCampo("errorUPC", "El código UPC debe contener solo números.");
    esValido = false;
  } else if (codigoUPC.length < 6 || codigoUPC.length > 14) {
    mostrarErrorCampo("errorUPC", "El código UPC debe tener entre 6 y 14 dígitos.");
    esValido = false;
  }

  if (cantidadTexto === "") {
    mostrarErrorCampo("errorCantidad", "La cantidad es obligatoria.");
    esValido = false;
  } else if (!/^\d+$/.test(cantidadTexto) || Number(cantidadTexto) <= 0) {
    mostrarErrorCampo("errorCantidad", "La cantidad debe ser un número entero mayor a 0.");
    esValido = false;
  }

  if (fechaVencimiento === "") {
    mostrarErrorCampo("errorFecha", "La fecha de vencimiento es obligatoria.");
    esValido = false;
  } else {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaIngresada = new Date(fechaVencimiento + "T00:00:00");

    if (fechaIngresada < hoy) {
      mostrarErrorCampo("errorFecha", "La fecha no puede ser anterior a hoy.");
      esValido = false;
    }
  }

  if (sector === "") {
    mostrarErrorCampo("errorSector", "Debés seleccionar un sector.");
    esValido = false;
  }

  return esValido;
}

function mostrarErrorCampo(idSpanError, mensaje) {
  const span = document.getElementById(idSpanError);
  span.textContent = mensaje;
}

function limpiarErrores() {
  document.querySelectorAll(".campo__error").forEach((span) => {
    span.textContent = "";
  });
}

/* ===================================================================
   ELIMINACIÓN DE PRODUCTOS
=================================================================== */

function confirmarEliminacion(codigoUPC) {
  const producto = productos.find((item) => item.codigoUPC === codigoUPC);
  if (!producto) return;

  Swal.fire({
    icon: "question",
    title: "Eliminar producto",
    text: `¿Seguro que querés eliminar "${producto.nombre}"?`,
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#dc2626",
  }).then((resultado) => {
    if (!resultado.isConfirmed) return;

    productos = productos.filter((item) => item.codigoUPC !== codigoUPC);
    productosYaNotificados.delete(codigoUPC);
    guardarProductosEnLocalStorage();
    renderizarTodo();

    Swal.fire({
      icon: "success",
      title: "Producto eliminado",
      timer: 1500,
      showConfirmButton: false,
    });
  });
}

/* ===================================================================
   RENDERIZADO
=================================================================== */

function renderizarTodo() {
  renderizarTabla();
  actualizarContadores();
  alertarProductosProximosAVencer();
}

function obtenerProductosFiltrados() {
  return productos.filter((producto) => {
    const diasRestantes = calcularDiasRestantes(producto.fechaVencimiento);
    const { texto: estadoTexto } = determinarEstado(diasRestantes);

    const coincideFiltro = coincideConFiltro(estadoTexto, filtroActivo);

    const coincideBusqueda =
      producto.nombre.toLowerCase().includes(textoBusqueda) ||
      producto.codigoUPC.toLowerCase().includes(textoBusqueda) ||
      producto.sector.toLowerCase().includes(textoBusqueda);

    return coincideFiltro && coincideBusqueda;
  });
}

function coincideConFiltro(estadoTexto, filtro) {
  if (filtro === "todos") return true;
  if (filtro === "vigente") return estadoTexto === "Vigente";
  if (filtro === "proximo") return estadoTexto === "Próximo a vencer" || estadoTexto === "Vence hoy";
  if (filtro === "vencido") return estadoTexto === "Vencido";
  return true;
}

function renderizarTabla() {
  const cuerpoTabla = document.getElementById("cuerpoTabla");
  const mensajeVacio = document.getElementById("mensajeVacio");

  const productosFiltrados = obtenerProductosFiltrados();

  cuerpoTabla.innerHTML = "";

  if (productosFiltrados.length === 0) {
    mensajeVacio.style.display = "block";
    return;
  }

  mensajeVacio.style.display = "none";

  productosFiltrados.forEach((producto) => {
    const diasRestantes = calcularDiasRestantes(producto.fechaVencimiento);
    const estado = determinarEstado(diasRestantes);

    const fila = document.createElement("tr");

    fila.innerHTML = `
      <td>${producto.nombre}</td>
      <td>${producto.codigoUPC}</td>
      <td>${producto.cantidad}</td>
      <td>${formatearFecha(producto.fechaVencimiento)}</td>
      <td>${producto.sector}</td>
      <td>${diasRestantes}</td>
      <td><span class="estado ${estado.clase}">${estado.texto}</span></td>
      <td>
        <button class="boton boton--eliminar" data-upc="${producto.codigoUPC}">Eliminar</button>
      </td>
    `;

    cuerpoTabla.appendChild(fila);
  });
}

function actualizarContadores() {
  const total = productos.length;

  let proximos = 0;
  let vencidos = 0;

  productos.forEach((producto) => {
    const diasRestantes = calcularDiasRestantes(producto.fechaVencimiento);

    if (diasRestantes < 0) {
      vencidos++;
    } else if (diasRestantes <= DIAS_LIMITE_PROXIMO) {
      proximos++;
    }
  });

  document.getElementById("contadorTotal").textContent = total;
  document.getElementById("contadorProximos").textContent = proximos;
  document.getElementById("contadorVencidos").textContent = vencidos;
}

/* ===================================================================
   ALERTA DE PRODUCTOS PRÓXIMOS A VENCER
=================================================================== */

function alertarProductosProximosAVencer() {
  const productosParaAlertar = productos.filter((producto) => {
    const diasRestantes = calcularDiasRestantes(producto.fechaVencimiento);
    const faltanExactamenteElLimite = diasRestantes === DIAS_PARA_ALERTA;
    const yaFueNotificado = productosYaNotificados.has(producto.codigoUPC);

    return faltanExactamenteElLimite && !yaFueNotificado;
  });

  if (productosParaAlertar.length === 0) return;

  productosParaAlertar.forEach((producto) => productosYaNotificados.add(producto.codigoUPC));

  const listaHtml = productosParaAlertar
    .map((producto) => {
      const diasRestantes = calcularDiasRestantes(producto.fechaVencimiento);
      const textoDias = diasRestantes === 0 ? "vence hoy" : `vence en ${diasRestantes} día(s)`;
      return `<li><strong>${producto.nombre}</strong> ${textoDias}</li>`;
    })
    .join("");

  Swal.fire({
    icon: "warning",
    title: "⚠️ Productos próximos a vencer",
    html: `<ul style="text-align:left; margin: 0 auto; max-width: 320px;">${listaHtml}</ul>`,
    confirmButtonText: "Entendido",
  });
}
