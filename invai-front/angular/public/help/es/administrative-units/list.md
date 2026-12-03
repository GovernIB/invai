### Unidades orgánicas

#### Objetivo

Consultar el árbol de las unidades orgánicas del directorio DIR3CAIB con el que trabaja INVAI,
encontrar una, abrir su detalle y sincronizarlas con DIR3CAIB. Solo para el perfil INV_SUPER.

#### Cómo se accede

En el menú lateral, abra **Mantenimientos** y elija **Ut. Orgánica**, la primera sección. Si ya está
en **Mantenimientos**, haga clic en la pestaña **Ut. Orgánica**. La lista se abre con las unidades
vigentes.

![Lista de unidades orgánicas con el recuadro de sincronización arriba y el árbol abierto en el Govern y las primeras consejerías](imgs/list.webp)

#### Acciones disponibles

- **Despliega todas las unidades orgánicas** (el botón de las dobles flechas hacia abajo): despliega
  todas las unidades cargadas que tienen unidades dependientes. Cuando ya están todas desplegadas, el
  botón pasa a **Pliega todas las unidades orgánicas** y las vuelve a plegar. Está desactivado si
  ninguna unidad tiene unidades dependientes.
- **Filtros** (el botón del embudo): abre y cierra el **Buscador**.
- **Mostrar / ocultar columnas**: elige las columnas de la tabla.
- **Sincronizar ahora**: vea más abajo.

##### Sincronización con DIR3CAIB

Encima de la lista sale el recuadro **Sincronización con DIR3CAIB**, que
explica para qué sirve la sincronización y muestra la **Última sincronización**: la fecha y la hora y
el resultado (**Correcta**, **Fallida** o **En curso**). Si todavía no se ha hecho ninguna, dice
«Todavía no se ha hecho ninguna sincronización.».

Haga clic en **Sincronizar ahora** para comparar las unidades de INVAI con DIR3CAIB y aplicarles los
cambios. Mientras dura, el botón dice «Sincronizando…». Al terminar, el aviso
**Sincronización completada** dice cuántas unidades se han añadido, modificado y eliminado, y se abre
la pantalla [Sincronización con DIR3CAIB](sync.md) con el resultado y los cambios. Si falla, sale el
error y también se abre esa pantalla, con el motivo.

#### Búsqueda y filtrado

El botón del embudo abre el **Buscador**, con estos filtros:

- **Nombre o código**: parte de la denominación o del código de la unidad.
- **Estado**: **Vigente** por defecto, así que la lista muestra solo las unidades vigentes. Las
  opciones son **Vigente**, **Extinguida**, **Anulada** y **Transitoria**. Si lo vacía, la lista
  muestra las unidades de todos los estados y aparece la columna **Estado**.

**Buscar** aplica los filtros y **Limpiar** los devuelve a los valores iniciales y vuelve a buscar.
El número sobre el embudo indica cuántos filtros se aplicaron en la última búsqueda; por el
**Estado**, sale un **1** desde el principio.

Sobre la tabla, **Filtros aplicados** muestra cada filtro de la última búsqueda con su valor. La cruz
de un filtro lo quita y vuelve a buscar; quitar el **Estado** muestra las unidades de todos los
estados. Más detalles en [Trucos de la interfaz](../getting-started/interface-tips.md).

#### Tabla de resultados

La tabla muestra las unidades en árbol: cada unidad sale debajo de su unidad superior, un poco más
adentro. La flecha delante del código despliega o pliega las unidades que dependen de ella. Al abrir
la lista, las unidades de más arriba están desplegadas, de modo que se ve el primer nivel que depende
de ellas.

Columnas que se ven por defecto:

- **Código**, con la versión de la unidad al lado (por ejemplo «v2»). No se puede ocultar.
- **Denominación**

Columnas ocultas, que puede mostrar con **Mostrar / ocultar columnas**:

- **Estado**, que se muestra sola cuando vacía el filtro **Estado**.
- **Nivel**
- **Unidad superior**

Sale todo el árbol a la vez, ordenado por denominación y sin páginas. Si busca por **Nombre o
código**, todas las unidades quedan desplegadas para que vea las coincidencias.

Para abrir una unidad, haga un clic en la fila, o sitúese en ella con
<kbd>Tab</kbd> y pulse <kbd>Intro</kbd>: se abre su
[Detalle de una unidad orgánica](detail.md). Los tres puntos del final de la fila abren el menú con
la opción **Consultar**, que hace lo mismo.

#### Condiciones y permisos

- Las unidades orgánicas requieren el perfil INV_SUPER. Con los demás perfiles, **Ut. Orgánica** no
  sale ni en el menú lateral ni en las pestañas de **Mantenimientos**, y las direcciones de las
  unidades llevan a **Mantenimientos**.
- Si la lista no se puede cargar, sale el aviso «No se han podido cargar las unidades orgánicas.».
