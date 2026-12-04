### Informe de aplicaciones

#### Objetivo

Sacar una lista de aplicaciones con los datos de cualquier pestaña de la ficha, filtrarla por esos
datos y exportarla a un fichero CSV.

#### Cómo se accede

En el menú lateral, elija **Informes**. La pantalla se abre con el **Buscador** desplegado y la tabla
con las aplicaciones activas.

![Informe de aplicaciones con el Buscador abierto, el filtro aplicado del Estado y tres aplicaciones de ejemplo en la tabla](imgs/applications.webp)

#### Acciones disponibles

- **Búsqueda rápida**: busca mientras escribe, sin pulsar <kbd>Intro</kbd>, y vuelve a la primera
  página. La cruz del cuadro la borra.
- **Filtros** (el botón del embudo): abre y cierra el **Buscador**.
- **Mostrar / ocultar columnas**: elige las columnas de la tabla y del fichero exportado.
- **Exporta el informe a CSV** (el botón de la hoja de cálculo): descarga un fichero CSV con las
  aplicaciones de la última búsqueda, en el orden de la tabla y con las columnas que se ven. Al pasar
  el ratón, el botón dice «Exportar Excel (.xls)», pero el fichero es CSV y se abre con Excel.

Si la búsqueda no ha encontrado ninguna aplicación, en lugar de descargar el fichero sale el aviso
«No hay ninguna aplicación para exportar con los filtros aplicados.».

#### Búsqueda y filtrado

El **Buscador** tiene dos partes. Arriba, los filtros de la aplicación:

- **Prefijo**
- **Nombre de la aplicación**
- **Descripción**
- **Datos incompletos**: si lo activa, muestra solo las aplicaciones que tienen alguna sección de la
  ficha por completar.
- **Categorías**
- **Sistemas de información**
- **Ámbitos**
- **Comisiones informáticas**
- **Unidades administrativas**: escriba parte del nombre o del código de la unidad y elíjala de la
  lista.
- **Responsables**: escriba parte del nombre y elija a la persona de la lista.
- **Servidores**
- **Bases de datos**
- **Entornos**
- **Estado**: **Activo** por defecto, así que el informe muestra solo las aplicaciones activas.
  Vacíelo para verlas todas.

En los filtros de lista puede elegir más de un valor; el informe muestra las aplicaciones que tienen
alguno. En los filtros donde hay que elegir de la lista (**Unidades administrativas**,
**Responsables** y **Autorizados**), el texto escrito sin elegir nada no cuenta. Mientras se busca,
debajo del campo sale «Buscando…», y si no hay coincidencias, «Sin resultados».

**Más filtros**, al pie del **Buscador**, muestra un apartado para cada pestaña de la ficha. Haga clic
en el título de un apartado para desplegarlo; sus opciones se cargan la primera vez que lo abre. El
número junto al título dice cuántos filtros de ese apartado tiene aplicados.

![Más filtros con un apartado por pestaña y el apartado Desarrollo desplegado](imgs/more-filters.webp)

- **Responsables y autorizados**:
  - **Tipos de responsable**
  - **Responsable (nombre o correo)**
  - **Autorizados**: escriba parte del nombre y elija a la persona de la lista.
  - **Autorizado (nombre o correo)**
- **Sistemas y bases de datos**:
  - **Sistemas**
  - **Sistema (servidor, instancia o versión)**
  - **Base de datos (servidor, entorno o servicio)**
- **Desarrollo**:
  - **Con datos de desarrollo**: **Sí** o **No**.
  - **Proveedor**
  - **Tecnología**
- **Seguridad**:
  - **Proveedores de identidad**
  - **Materias ENS**
  - **Tratamientos de datos personales**
  - **Tipos de medida**
  - **Requisitos ENS**
  - **Medida (tipo o requisito)**
  - **Niveles de riesgo**
  - **Ámbitos de riesgo**
  - **Riesgo (ámbito o nivel)**
  - **Nombre del rol**
  - **Sistema del rol**
  - **Rol (nombre o descripción)**
  - **Contextos web**
  - **Ámbitos del contexto web**
  - **URL del contexto web**
  - **Contexto web (nombre, ámbito o URL)**
- **Accesibilidad**:
  - **Con datos de accesibilidad**: **Sí** o **No**.
- **Datos**:
  - **Con datos abiertos o de reutilización**: **Sí** o **No**.
- **Integración**:
  - **Con conexiones de integración**: **Sí** o **No**.
  - **Sistemas externos**
  - **Tecnologías de integración**
- **Documentación**:
  - **Título del documento**
  - **Categorías de documento**
  - **Subcategorías de documento**
  - **Estados del documento**
  - **Tipos de fichero**
  - **Título del enlace**
  - **Descripción del enlace**
  - **Categorías de enlace**
  - **URL del enlace**

**Ocultar más filtros** vuelve a plegar estos apartados sin quitar los filtros que ha puesto en
ellos.

**Buscar** aplica los filtros y **Limpiar** los devuelve a los valores iniciales y vuelve a buscar.
El número sobre el embudo indica cuántos filtros se aplicaron en la última búsqueda; por el
**Estado**, sale un **1** desde el principio.

Sobre la tabla, **Filtros aplicados** muestra cada filtro de la última búsqueda con su valor. La cruz
de un filtro lo quita y vuelve a buscar. Más detalles en
[Trucos de la interfaz](../getting-started/interface-tips.md).

#### Tabla de resultados

Una fila por aplicación. Columnas que se ven por defecto:

- **Código**
- **Prefijo**
- **Nombre**
- **Categoría**
- **Campo**
- **Unidad orgánica**
- **Estado**, que solo se ve cuando vacía el filtro **Estado**.
- **Responsables**
- **Sistemas**
- **Bases de datos**
- **Tecnologías**

**Código** y **Nombre** no se pueden ocultar. Con **Mostrar / ocultar columnas** puede añadir
cualquier otro dato de la ficha, agrupado como en la ficha:

- Aplicación: **Id**, **Descripción**, **Fecha de caducidad**, **Discrepancia DIR3**,
  **Tipo de sistema** y **Comisión**.
- Responsables: **Autorizados**.
- Sistemas y BD: **Observaciones sistemas y BD**.
- Desarrollo: **Entorno de desarrollo**, **Modalidad**, **Código de desarrollo**,
  **Adaptación al estándar**, **Fecha de revisión**, **Observaciones desarrollo** y
  **Proveedores**.
- Seguridad: **Observaciones seguridad**, **Clasificaciones ENS**, **Medidas de seguridad**,
  **Riesgos**, **Roles** y **Contextos web**.
- Accesibilidad: **Cumplimiento accesibilidad**, **Segmento de clasificación**, **URL pública**,
  **Aplicación móvil**, **Nombre de la aplicación móvil**, **Contenido no accesible**,
  **Observaciones accesibilidad** y **Caducidad accesibilidad**.
- Datos: **Observaciones datos**, **URL Open Data** y **URL Reutilización**.
- Integración: **Observaciones integración** y **Conexiones**.
- Documentación: **Documentos** y **Enlaces**.

Las columnas con varios registros, como **Responsables** o **Tecnologías**, muestran uno por línea.
Las columnas con flechas en el título se pueden ordenar haciendo clic en él. Debajo de la tabla se
puede cambiar de página y elegir cuántas filas se ven (10 por defecto).

Para abrir una aplicación, haga un clic en la fila, o sitúese en ella con <kbd>Tab</kbd> y pulse
<kbd>Intro</kbd>: se abre su ficha, en la pestaña **General**. Los tres puntos del final de la fila
abren el menú con la opción **Consultar**, que hace lo mismo.

#### Condiciones y permisos

- Cada persona ve solo las columnas y los filtros de las pestañas de la ficha que puede consultar:
  Responsables, Sistemas y BD, Desarrollo, Seguridad, Accesibilidad, Datos e Integraciones. Un
  apartado de **Más filtros** sin ningún filtro disponible no sale. Los datos de la aplicación y la
  Documentación son para todo el mundo.
- Los filtros **Responsables** y **Autorizados**, que eligen personas de una lista, solo salen a
  quien puede modificar los responsables. El resto puede buscarlos con
  **Responsable (nombre o correo)** y **Autorizado (nombre o correo)**.
- Si el informe no se puede cargar, sale el aviso «No se ha podido cargar el informe.»; si falla la
  exportación, «No se ha podido exportar el informe.».
