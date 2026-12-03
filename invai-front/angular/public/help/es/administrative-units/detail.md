### Detalle de una unidad orgánica

#### Objetivo

Consultar los datos de una unidad orgánica, el lugar que ocupa en la jerarquía y las aplicaciones que
tiene asignadas.

#### Cómo se accede

En [Unidades orgánicas](list.md), haga clic en la fila de la unidad o elija **Consultar** en el menú
de los tres puntos. El título de la pantalla es la denominación de la unidad.

![Detalle de una unidad orgánica con los datos básicos, la jerarquía y tres aplicaciones de ejemplo en Aplicaciones asociadas](imgs/detail.webp)

#### Acciones disponibles

- **Árbol de unidades orgánicas** (el botón de la flecha hacia la izquierda, en el apartado
  **Jerarquía**): vuelve a la lista de unidades.
- **Filtros** (el botón del embudo del apartado **Aplicaciones asociadas**): abre y cierra el
  **Buscador** de las aplicaciones.

#### Datos de la unidad

**Datos básicos**:

- **Código**, con la versión de la unidad al lado (por ejemplo «v2»).
- **Denominación**
- **Estado**: **Vigente**, **Extinguida**, **Anulada** o **Transitoria**.

**Jerarquía**:

- **Nivel jerárquico**
- **Unidad orgánica raíz**: la consejería de la que depende la unidad.
- **Unidad orgánica superior**: la unidad de la que depende directamente.

De cada unidad relacionada se muestra el código, la versión y la denominación. **Ninguna** quiere
decir que el dato no tiene valor, por ejemplo la unidad superior de la unidad de más arriba.

#### Búsqueda y filtrado

El apartado **Aplicaciones asociadas** lista las aplicaciones asignadas a la unidad. El botón del
embudo abre el **Buscador**, con los mismos filtros que la
[Lista de aplicaciones](../applications/list.md#busqueda-y-filtrado) excepto
**Ud. Administrativa**, que ya es la de la unidad. **Estado** es **Activo** por defecto, así que se
ven solo las aplicaciones activas.

**Buscar** aplica los filtros y **Limpiar** los devuelve a los valores iniciales y vuelve a buscar.
Sobre la tabla, **Filtros aplicados** muestra cada filtro de la última búsqueda; la cruz de un filtro
lo quita y vuelve a buscar.

#### Tabla de resultados

Las columnas, la ordenación y las páginas son las de la
[Lista de aplicaciones](../applications/list.md#tabla-de-resultados): **Comisión informática** y
**Estado** están ocultas y **Estado** se muestra sola cuando vacía el filtro **Estado**.

Para abrir una aplicación, haga un clic en la fila, o sitúese en ella con <kbd>Tab</kbd> y pulse
<kbd>Intro</kbd>: se abre su ficha, en la pestaña **General**. Los tres puntos del final de la fila
abren el menú de la aplicación:

- **Consultar**: abre la ficha para consultarla.
- **Editar**: abre la pestaña **General** de la ficha directamente en edición.

#### Condiciones y permisos

- Esta pantalla requiere el perfil INV_SUPER. Sin ese perfil, lleva a **Mantenimientos**.
- **Editar** no está disponible para las aplicaciones inactivas.
- Si la unidad no se puede cargar, sale «No se ha podido cargar la unidad orgánica.» con el botón
  **Árbol de unidades orgánicas**. Si no se pueden cargar las aplicaciones, sale el aviso «No se han
  podido cargar las aplicaciones.».
