### Unitats orgàniques

#### Objectiu

Consultar l'arbre de les unitats orgàniques del directori DIR3CAIB amb què treballa INVAI, trobar-ne
una, obrir-ne el detall i sincronitzar-les amb DIR3CAIB. Només per al perfil INV_SUPER.

#### Com s'hi accedeix

Al menú lateral, obriu **Manteniments** i trieu **Ut. Orgànica**, la primera secció. Si ja sou a
**Manteniments**, feu clic a la pestanya **Ut. Orgànica**. La llista s'obre amb les unitats vigents.

![Llista d'unitats orgàniques amb el requadre de sincronització a dalt i l'arbre obert al Govern i a les primeres conselleries](imgs/list.webp)

#### Accions disponibles

- **Desplega totes les unitats orgàniques** (el botó de les dobles fletxes cap avall): desplega totes
  les unitats carregades que en tenen de dependents. Quan ja estan totes desplegades, el botó passa a
  **Plega totes les unitats orgàniques** i les torna a plegar. Està desactivat si cap unitat no en té
  de dependents.
- **Filtres** (el botó de l'embut): obre i tanca el **Cercador**.
- **Mostra / oculta columnes**: tria les columnes de la taula.
- **Sincronitzar ara**: vegeu més avall.

##### Sincronització amb DIR3CAIB

A dalt de la llista surt el requadre **Sincronització amb DIR3CAIB**, que
explica per a què serveix la sincronització i mostra l'**Última sincronització**: la data i l'hora i
el resultat (**Correcta**, **Fallida** o **En curs**). Si encara no se n'ha fet cap, diu «Encara no
s'ha fet cap sincronització.».

Feu clic a **Sincronitzar ara** per comparar les unitats d'INVAI amb DIR3CAIB i aplicar-hi els
canvis. Mentre dura, el botó diu «Sincronitzant…». En acabar, l'avís **Sincronització completada**
diu quantes unitats s'han afegit, modificat i eliminat, i s'obre la pantalla
[Sincronització amb DIR3CAIB](sync.md) amb el resultat i els canvis. Si falla, surt l'error i també
s'obre aquesta pantalla, amb el motiu.

#### Cerca i filtres

El botó de l'embut obre el **Cercador**, amb aquests filtres:

- **Nom o codi**: part de la denominació o del codi de la unitat.
- **Estat**: **Vigent** per defecte, així que la llista mostra només les unitats vigents. Les opcions
  són **Vigent**, **Extingida**, **Anul·lada** i **Transitòria**. Si el buideu, la llista mostra les
  unitats de tots els estats i hi apareix la columna **Estat**.

**Cerca** aplica els filtres i **Neteja** els torna als valors inicials i torna a cercar. El número
sobre l'embut indica quants filtres es van aplicar a l'última cerca; per l'**Estat**, hi surt un
**1** des del principi.

Sobre la taula, **Filtres aplicats** mostra cada filtre de l'última cerca amb el seu valor. La creu
d'un filtre el treu i torna a cercar; treure l'**Estat** mostra les unitats de tots els estats. Més
detalls a [Trucs de la interfície](../getting-started/interface-tips.md).

#### Taula de resultats

La taula mostra les unitats en arbre: cada unitat surt a sota de la seva unitat superior, una mica
més endins. La fletxa de davant del codi desplega o plega les unitats que en depenen. En obrir la
llista, les unitats de dalt de tot estan desplegades, de manera que es veu el primer nivell que en
depèn.

Columnes que es veuen per defecte:

- **Codi**, amb la versió de la unitat al costat (per exemple «v2»). No es pot amagar.
- **Denominació**

Columnes amagades, que podeu mostrar amb **Mostra / oculta columnes**:

- **Estat**, que es mostra sola quan buideu el filtre **Estat**.
- **Nivell**
- **Unitat superior**

Surt tot l'arbre alhora, ordenat per denominació i sense pàgines. Si cerqueu per **Nom o codi**,
totes les unitats queden desplegades perquè vegeu les coincidències.

Per obrir una unitat, feu un clic a la fila, o situeu-vos-hi amb
<kbd>Tab</kbd> i premeu <kbd>Intro</kbd>: s'obre el seu
[Detall d'una unitat orgànica](detail.md). Els tres punts del final de la fila obren el menú amb
l'opció **Consulta**, que fa el mateix.

#### Condicions i permisos

- Les unitats orgàniques requereixen el perfil INV_SUPER. Amb els altres perfils, **Ut. Orgànica**
  no surt ni al menú lateral ni a les pestanyes de **Manteniments**, i les adreces de les unitats
  porten a **Manteniments**.
- Si la llista no es pot carregar, surt l'avís «No s'han pogut carregar les unitats orgàniques.».
