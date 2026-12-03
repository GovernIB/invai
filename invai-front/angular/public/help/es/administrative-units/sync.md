### Sincronización con DIR3CAIB

#### Objetivo

Ver el resultado de la última sincronización de las unidades orgánicas con DIR3CAIB y los cambios que
aplicó, y lanzar una nueva.

INVAI trabaja con una copia de las unidades orgánicas de DIR3CAIB. La sincronización compara esa
copia con DIR3CAIB y le aplica los cambios: unidades nuevas, unidades modificadas y unidades que
DIR3CAIB ya no tiene. Las aplicaciones se asignan a estas unidades, así que una copia antigua puede
ofrecer unidades extinguidas y no ofrecer las nuevas.

#### Cómo se accede

En [Unidades orgánicas](list.md), haga clic en **Sincronizar ahora**: cuando termina la
sincronización, se abre esta pantalla. Para volver a la lista, haga clic en **Ut. Orgánica** en la
ruta de navegación.

![Pantalla de sincronización con una última sincronización fallida: inicio, fin, resultado, motivo, tipo y quién la lanzó](imgs/sync.webp)

#### Acciones disponibles

- **Sincronizar ahora**, en la cabecera: lanza una sincronización nueva. Mientras dura, el botón dice
  «Sincronizando…». Al terminar, el aviso **Sincronización completada** dice cuántas unidades se han
  añadido, modificado y eliminado, y la pantalla muestra el resultado nuevo.
- **Filtros de los cambios** (el botón del embudo del apartado
  **Cambios de la última sincronización**): abre y cierra el **Buscador** de los cambios.

#### Última sincronización

- **Inicio**: fecha y hora en que empezó.
- **Fin**: fecha y hora en que terminó, si ya ha terminado.
- **Resultado**: **Correcta**, **Fallida** o **En curso**.
- **Motivo**: por qué ha fallado, si el resultado es **Fallida**.
- **Unidades añadidas**, **Unidades modificadas** y **Unidades eliminadas**, si el resultado es
  **Correcta**.
- **Tipo**: **Manual**, si la lanzó una persona, o **Automática**.
- **Lanzada por**: quién la lanzó, si consta.

Si la sincronización ha ido bien pero no ha encontrado nada, dice «La sincronización no ha encontrado
ningún cambio.». Si todavía no se ha hecho ninguna, «Todavía no se ha hecho ninguna
sincronización.».

#### Búsqueda y filtrado

El apartado **Cambios de la última sincronización** solo sale cuando la última ha sido **Correcta** y
ha cambiado alguna unidad. El botón del embudo abre el **Buscador**, con un filtro:

- **Tipo de cambio**: **Añadida**, **Modificada** o **Eliminada**. Vacío, muestra todos los cambios.

**Buscar** aplica el filtro y **Limpiar** lo vacía y vuelve a buscar. Sobre la tabla,
**Filtros aplicados** muestra el filtro de la última búsqueda; la cruz lo quita y vuelve a buscar.

#### Tabla de resultados

Una fila por unidad añadida o eliminada y una por cada dato que ha cambiado de una unidad modificada:

- **Código**
- **Unidad orgánica**
- **Cambio**: **Añadida**, **Modificada** o **Eliminada**.
- **Campo**: el dato que ha cambiado, solo en los cambios **Modificada**: **Denominación**,
  **Denominación cooficial**, **Unidad superior**, **Nivel**, **Estado** o **Versión**.
- **Valor anterior** y **Valor nuevo**: solo en los cambios **Modificada**. «Sin valor» quiere decir
  que antes o después el dato estaba vacío.

**Código**, **Unidad orgánica** y **Cambio** se pueden ordenar haciendo clic en el título. Debajo de
la tabla se puede cambiar de página y elegir cuántas filas se ven (10 por defecto). Las filas no se
abren.

#### Condiciones y permisos

- Esta pantalla y la sincronización requieren el perfil INV_SUPER. Sin ese perfil, la pantalla
  lleva a **Mantenimientos**.
- Si no se puede consultar la última sincronización, sale «No se ha podido consultar la última
  sincronización.»; si no se pueden cargar los cambios, «No se han podido cargar los cambios de la
  sincronización.».
- Si la sincronización falla, sale un error y el resultado queda como **Fallida**, con su
  **Motivo**.
