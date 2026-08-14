# Control de Vencimientos

## Descripción

Aplicación web que permite registrar productos (nombre, código UPC, cantidad, fecha de vencimiento y sector) y controlar automáticamente cuáles están próximos a vencer, vencidos o vigentes. Cuando a un producto le quedan **exactamente 7 días** para vencer, el sistema muestra una alerta visual mediante SweetAlert2.

## Objetivo

Proyecto realizado como evaluación práctica de un curso de JavaScript. Su objetivo es demostrar el manejo de JavaScript vanilla aplicado a un caso de negocio real y simple: el control de vencimiento de productos en un comercio (depósito, heladera, freezer, góndola, almacén).

## Tecnologías utilizadas

- HTML5 semántico
- CSS3 (puro, sin frameworks)
- JavaScript vanilla (ES6+)
- Fetch API
- JSON
- localStorage

## Librería utilizada

- **SweetAlert2** (cargada por CDN en `index.html`): reemplaza por completo el uso de `alert()`, `confirm()` y `prompt()`. Se usa para confirmar la eliminación de productos, avisar errores de validación, informar de UPC duplicados y mostrar la alerta de productos próximos a vencer.

## Estructura de carpetas

```
control-vencimientos/
│
├── index.html
│
├── css/
│   └── styles.css
│
├── js/
│   └── app.js
│
├── data/
│   └── productos.json
│
└── README.md
```

## Cómo ejecutar el proyecto

No requiere backend ni instalación de dependencias. Al usar `fetch()` sobre un archivo local, algunos navegadores bloquean la petición si se abre `index.html` directamente con doble clic (protocolo `file://`). Por eso se recomienda levantar un servidor local simple, por ejemplo:

- Con la extensión "Live Server" de VS Code, o
- Con Python: `python -m http.server` (parado dentro de la carpeta `control-vencimientos`) y luego abrir `http://localhost:8000` en el navegador.

## Cómo funciona el sistema de vencimientos

1. Al registrar o cargar un producto, se calcula la diferencia en días entre la fecha actual y su `fechaVencimiento` mediante la función `calcularDiasRestantes()`, que trabaja con objetos `Date`.
2. Según el resultado, `determinarEstado()` clasifica al producto en uno de cuatro estados (esto es independiente de la alerta emergente, ver más abajo):
   - **Vencido**: días restantes menor a 0.
   - **Vence hoy**: días restantes igual a 0.
   - **Próximo a vencer**: días restantes entre 1 y 6.
   - **Vigente**: días restantes mayor a 6.
3. La alerta emergente de SweetAlert2 se dispara **solo cuando faltan exactamente 7 días** para el vencimiento (constante `DIAS_PARA_ALERTA` en `app.js`), no antes ni después. Para que la alerta no se repita cada vez que se vuelve a dibujar la tabla, se guarda el código UPC de los productos ya notificados en un `Set` en memoria (si se recarga la página, se vuelve a notificar una única vez).

> Nota: como la alerta dispara justo a los 7 días y el estado "Próximo a vencer" arranca en 6, un producto puede pasar de "Vigente" a mostrar la alerta un día antes de que la tabla lo marque como "Próximo a vencer". Si preferís que ambos coincidan, avisame y lo ajusto.

### Cómo probar los distintos estados

Las fechas de `data/productos.json` están pensadas en relación al 11/08/2026. Como son fechas fijas, con el paso del tiempo dejan de representar los cuatro estados. Para volver a demostrar la aplicación en otra fecha:

1. Borrar los datos guardados en el navegador (`localStorage.clear()` desde la consola del navegador, o botón "Vaciar datos del sitio" en las herramientas de desarrollador), para que la app vuelva a leer el JSON.
2. Editar `data/productos.json` y ajustar las fechas `fechaVencimiento` de algunos productos:
   - Una fecha **anterior a hoy** → producto vencido.
   - La fecha **de hoy** → "vence hoy".
   - Una fecha entre **1 y 6 días** después de hoy → próximo a vencer.
   - Una fecha **más de 6 días** después de hoy → vigente.

## Cómo se utiliza Fetch

En `app.js`, dentro de `inicializarAplicacion()`, se usa `fetch("./data/productos.json")` junto con `async/await` y `try/catch` para obtener los productos iniciales. Este fetch solo se ejecuta la primera vez que se abre la aplicación (cuando todavía no hay datos guardados en localStorage); si falla, se informa el error mediante SweetAlert2, nunca por consola.

## Cómo se utiliza localStorage

Se usa para que los productos (tanto los iniciales del JSON como los que registra el usuario) persistan entre recargas de la página, sin necesidad de un backend. Cada vez que se agrega o elimina un producto, el array completo se guarda con `localStorage.setItem()` bajo la clave `controlVencimientos_productos`. Al volver a abrir la app, si esa clave ya existe, se cargan los productos directamente desde ahí en lugar de volver a hacer fetch.

## Cómo se utiliza SweetAlert2

Se carga por CDN en `index.html` (`<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>`) y se usa en `app.js` con `Swal.fire({...})` para:

- Avisar que un producto (o varios) están próximos a vencer.
- Confirmar la eliminación de un producto.
- Confirmar que un producto se registró correctamente.
- Avisar que un código UPC ya está registrado.
- Informar errores al cargar el archivo JSON.

## Conceptos de JavaScript utilizados

- Manipulación del DOM (`createElement`, `innerHTML`, `querySelector`, `classList`, etc.)
- Eventos (`DOMContentLoaded`, `submit`, `click`, `input`)
- Arrays y objetos
- Métodos de arrays: `map()`, `filter()`, `find()`, `forEach()`, `some()`
- Funciones y arrow functions
- Template literals
- Destructuring (en `validarFormulario`)
- Fetch API
- JSON (`JSON.stringify`, `JSON.parse`)
- Objetos `Date` para el cálculo de vencimientos
- `localStorage`
- Condicionales
- `try/catch`
- SweetAlert2 (librería externa)

---

## Cómo defender este proyecto

Guía rápida para explicar el proyecto frente al profesor, señalando en qué parte del código está cada concepto:

- **Arrays**: el array `productos` en `app.js` contiene todos los objetos producto durante la ejecución. También se usan arrays devueltos por `filter()` en `obtenerProductosFiltrados()`.

- **Objetos**: cada producto es un objeto con las propiedades `id`, `nombre`, `codigoUPC`, `fechaVencimiento` y `sector`. Se ve tanto en `data/productos.json` como en el objeto `nuevoProducto` que se crea al registrar.

- **Fetch**: en `inicializarAplicacion()`, la línea `fetch("./data/productos.json")` obtiene los datos iniciales. Se explica que solo se ejecuta la primera vez, porque después la app usa localStorage.

- **JSON**: `data/productos.json` es la fuente de datos inicial. `JSON.parse()` y `JSON.stringify()` se usan para guardar y leer productos de localStorage.

- **DOM**: toda la tabla de productos se genera dinámicamente con `document.createElement`, `innerHTML` y `appendChild` dentro de `renderizarTabla()`. Ningún producto está escrito a mano en el HTML.

- **Eventos**: `submit` en el formulario (`manejarRegistroProducto`), `click` en los botones de filtro y en el botón "Eliminar" (usando delegación de eventos sobre `cuerpoTabla`), `input` en el buscador, y `DOMContentLoaded` para inicializar todo cuando el HTML terminó de cargar.

- **Funciones**: el código está dividido en funciones con una sola responsabilidad, por ejemplo `calcularDiasRestantes()`, `determinarEstado()`, `validarFormulario()`, `renderizarTabla()`, `actualizarContadores()`.

- **Métodos de arrays**: `map()` para transformar ids, `filter()` para aplicar búsqueda/filtros, `find()` para ubicar un producto por UPC, `forEach()` para recorrer productos al contar estados, `some()` para verificar si un UPC ya existe.

- **Date**: `calcularDiasRestantes()` crea dos objetos `Date` (hoy y la fecha de vencimiento), los normaliza a medianoche con `setHours(0,0,0,0)` y resta sus milisegundos para obtener la diferencia en días.

- **localStorage**: `guardarProductosEnLocalStorage()` y `obtenerProductosDeLocalStorage()` centralizan la lectura y escritura, así se puede explicar en un solo lugar cómo persisten los datos.

- **SweetAlert2**: cada `Swal.fire(...)` reemplaza un `alert()`, `confirm()` o `prompt()` que estaría prohibido usar. Se puede mostrar en vivo la alerta de "producto próximo a vencer" agregando un producto con fecha cercana a hoy.

- **Lógica de los 6 días**: la constante `DIAS_LIMITE_ALERTA = 6` se usa en `determinarEstado()` (para clasificar como "Próximo a vencer") y en `alertarProductosProximosAVencer()` (para decidir qué productos notificar). Como la condición es `diasRestantes >= 0 && diasRestantes <= 6`, cubre tanto los productos que vencen hoy como los que vencen dentro de los próximos 6 días, y se apoya en un `Set` (`productosYaNotificados`) para no repetir la misma alerta en cada renderizado.
