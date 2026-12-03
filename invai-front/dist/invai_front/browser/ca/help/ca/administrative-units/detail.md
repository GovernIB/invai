### Detall d'una unitat orgànica

#### Objectiu

Consultar les dades d'una unitat orgànica, el lloc que ocupa a la jerarquia i les aplicacions que hi
estan assignades.

#### Com s'hi accedeix

A [Unitats orgàniques](list.md), feu clic a la fila de la unitat o trieu **Consulta** al menú dels
tres punts. El títol de la pantalla és la denominació de la unitat.

![Detall d'una unitat orgànica amb les dades bàsiques, la jerarquia i tres aplicacions d'exemple a Aplicacions associades](imgs/detail.webp)

#### Accions disponibles

- **Arbre d'unitats orgàniques** (el botó de la fletxa cap a l'esquerra, a l'apartat **Jerarquia**):
  torna a la llista d'unitats.
- **Filtres** (el botó de l'embut de l'apartat **Aplicacions associades**): obre i tanca el
  **Cercador** de les aplicacions.

#### Dades de la unitat

**Dades bàsiques**:

- **Codi**, amb la versió de la unitat al costat (per exemple «v2»).
- **Denominació**
- **Estat**: **Vigent**, **Extingida**, **Anul·lada** o **Transitòria**.

**Jerarquia**:

- **Nivell jeràrquic**
- **Unitat orgànica arrel**: la conselleria de la qual depèn la unitat.
- **Unitat orgànica superior**: la unitat de la qual depèn directament.

De cada unitat relacionada se'n mostra el codi, la versió i la denominació. **Cap** vol dir que la
dada no té valor, per exemple la unitat superior de la unitat de dalt de tot.

#### Cerca i filtres

L'apartat **Aplicacions associades** llista les aplicacions assignades a la unitat. El botó de
l'embut obre el **Cercador**, amb els mateixos filtres que la
[Llista d'aplicacions](../applications/list.md#cerca-i-filtres) excepte **Ut. Administrativa**, que
ja és la de la unitat. **Estat** és **Actiu** per defecte, així que es veuen només les aplicacions
actives.

**Cerca** aplica els filtres i **Neteja** els torna als valors inicials i torna a cercar. Sobre la
taula, **Filtres aplicats** mostra cada filtre de l'última cerca; la creu d'un filtre el treu i torna
a cercar.

#### Taula de resultats

Les columnes, l'ordenació i les pàgines són les de la
[Llista d'aplicacions](../applications/list.md#taula-de-resultats): **Comissió informàtica** i
**Estat** estan amagades i **Estat** es mostra sola quan buideu el filtre **Estat**.

Per obrir una aplicació, feu un clic a la fila, o situeu-vos-hi amb <kbd>Tab</kbd> i premeu
<kbd>Intro</kbd>: s'obre la seva fitxa, a la pestanya **General**. Els tres punts del final de la
fila obren el menú de l'aplicació:

- **Consulta**: obre la fitxa per consultar-la.
- **Edita**: obre la pestanya **General** de la fitxa directament en edició.

#### Condicions i permisos

- Aquesta pantalla requereix el perfil INV_SUPER. Sense aquest perfil, porta a **Manteniments**.
- **Edita** no està disponible per a les aplicacions inactives.
- Si la unitat no es pot carregar, surt «No s'ha pogut carregar la unitat orgànica.» amb el botó
  **Arbre d'unitats orgàniques**. Si no es poden carregar les aplicacions, surt l'avís «No s'han
  pogut carregar les aplicacions.».
