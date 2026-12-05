# GastroLocal
RestaurantePrueba
```
# GastroLocal

Aplicación web gastronómica diseñada para operar en un **servidor local cerrado en una única PC**, permitiendo que los teléfonos del local se conecten mediante la misma red Wi-Fi / red local sin depender de internet externa.

---

## Stack Técnico

- **Backend:** Node.js + Express (escuchando en `0.0.0.0` para aceptar conexiones de la red local).
- **Base de datos:** SQLite (archivo local almacenado en la PC servidora).
- **Frontend:** HTML, CSS y JavaScript puro con diseño responsive *mobile-first*.

---

## Instalación y Puesta en Marcha

### 1. Clonar el repositorio (en una PC nueva)
```bash
git clone https://github.com/maurolautarov/GastroLocal.git
cd GastroLocal

```

### 2\. Instalar dependencias

```
npm install

```

### 3\. Iniciar el servidor local

```
npm start

```

*(Al iniciar, la consola mostrará la IP local de la PC y el puerto, por ejemplo* *http://192.168.x.x:3000* *, para ingresar desde el navegador de los teléfonos conectados a la misma red).*

---

## Requisitos Funcionales y Criterios de Aceptación

### 1\. Usabilidad y organización del catálogo

* **RF-01 — Ordenamiento automático de productos**
  * Al abrir el catálogo o cualquier categoría, los productos se muestran ordenados automáticamente según el criterio activo sin intervención manual.
  * El usuario puede alternar entre **orden alfabético (A–Z)** y **orden por precio** (menor a mayor o mayor a menor) con un solo toque o clic.
  * Al agregar un nuevo producto al catálogo, se ubica automáticamente en la posición que le corresponde según el ordenamiento vigente.
* **RF-02 — Interfaz intuitiva y fluida**
  * Un usuario nuevo puede buscar un producto, armar un pedido y confirmarlo sin necesidad de instrucciones externas ni pasos redundantes.
  * Las acciones principales (buscar, agregar al pedido, modificar cantidades, confirmar) son visibles de forma directa y responden sin demoras ni pantallas intermedias innecesarias.
* **RF-12 — Espacio dedicado para la carta de comidas**
  * Existe una pestaña o sección exclusiva llamada **Carta** (o **Carta de comidas**) accesible desde el menú principal, tanto en la PC como en los teléfonos.
  * Los platos están organizados por categorías (ej. Entradas, Principales, Postres) manteniendo el ordenamiento automático definido (RF-01).
  * Cada plato muestra nombre, precio y una breve descripción o aclaración (ej. ingredientes o si está temporalmente no disponible), sin obligar a llevar un conteo numérico estricto de stock como en las bebidas (RF-07).
  * Desde la carta se puede agregar un plato directamente al pedido en curso con un toque.

---

### 2\. Gestión de pedidos (Carrito)

* **RF-03 — Ajuste directo de cantidades en el carrito**
  * Cada ítem dentro del carrito cuenta con controles visibles de **sumar (** **+** **)** y **restar (** **\-** **)** unidades.
  * Al sumar o restar unidades, el subtotal del ítem y el total general del pedido se actualizan al instante.
  * Si la cantidad de un producto llega a `0` al restar, el sistema elimina ese ítem del carrito sin afectar al resto del pedido.
  * No es necesario eliminar el producto y volver a buscarlo para cambiar la cantidad.

---

### 3\. Arquitectura de red local y control de acceso

* **RF-04 — Servidor local en PC**
  * El sistema puede iniciarse y operar por completo desde una única PC actuando como servidor local, sin depender de conexión a internet externa.
  * Desde la PC se habilita la red local a la que se conectan los demás dispositivos del local.
* **RF-05 — Conexión de dispositivos móviles al sistema**
  * Cualquier teléfono conectado a la red local generada por la PC puede acceder a la aplicación de forma inmediata desde su navegador.
  * Los pedidos, cambios de estado y actualizaciones de stock realizados desde un teléfono se reflejan de manera centralizada en la PC y en el resto de los dispositivos conectados.
* **RF-06 — Acceso mediante usuarios asignados**
  * Al ingresar desde un teléfono, el sistema exige autenticarse con un **usuario previamente creado** en la PC servidora.
  * Un usuario no registrado o deshabilitado no puede acceder ni operar en el sistema.
  * Cada acción realizada desde un teléfono queda asociada al usuario que inició sesión.

---

### 4\. Control de inventario y stock (con foco en bebidas)

* **RF-07 — Gestión de stock prioritaria para bebidas**
  * El sistema permite activar o gestionar el control de stock de forma selectiva por producto o categoría, asegurando que **todas las bebidas** y productos de alta rotación tengan seguimiento de existencias.
  * Los platos o productos que no requieran control estricto de inventario pueden operar sin bloquearse por falta de stock configurado.
* **RF-08 — Consulta de disponibilidad en tiempo real**
  * Al buscar cualquier bebida o trago (por ejemplo, un Negroni), el sistema muestra de inmediato su estado de disponibilidad actual (disponible, stock bajo o sin stock).
  * Si se confirma una venta desde cualquier teléfono o desde la PC, el stock disponible se descuenta automáticamente para todos los usuarios conectados.
* **RF-09 — Registro de ingreso de mercadería**
  * Existe una sección específica para registrar la entrada de nueva mercadería indicando el producto y la cantidad ingresada.
  * Al confirmar el ingreso, las existencias disponibles se suman automáticamente al stock actual y el movimiento queda registrado.
* **RF-10 — Panel de faltantes para dueños**
  * Los usuarios con rol de dueño cuentan con una vista dedicada donde se listan automáticamente todos los productos **sin stock** o por debajo del mínimo definido.
  * La lista se actualiza en tiempo real a medida que se realizan ventas o se registran nuevos ingresos de mercadería.

---

### 5\. Facturación y comprobantes

* **RF-11 — Emisión de facturas / comprobantes**
  * Al finalizar o cerrar un pedido, existe una acción visible para **generar factura / comprobante**.
  * El comprobante generado muestra de forma clara: fecha y hora, usuario que atendió, detalle de productos con cantidad y precio unitario, subtotal e importe total.
  * El comprobante puede visualizarse en pantalla, imprimirse desde la PC o exportarse/compartirse.
  * Una vez facturado un pedido, queda registrado en el historial como cerrado/facturado para evitar duplicar cobros.

---

## Plan de Desarrollo por Etapas

1. **Bloque 1 — Base, red local y acceso:** Estructura del proyecto, base de datos SQLite, seed inicial y login por roles (`RF-04`, `RF-05`, `RF-06`).
2. **Bloque 2 — Catálogo, Carta y Carrito:** Ordenamiento automático, sección de Carta de comidas y carrito con ajuste directo (`RF-01`, `RF-02`, `RF-03`, `RF-12`).
3. **Bloque 3 — Stock en tiempo real:** Control de existencias enfocado en bebidas, disponibilidad al buscar y descuento automático al confirmar pedidos (`RF-07`, `RF-08`).
4. **Bloque 4 — Gestión de dueños y Facturación:** Registro de ingreso de mercadería, panel de faltantes y emisión de comprobantes (`RF-09`, `RF-10`, `RF-11`).

```

```
