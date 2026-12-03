### Sincronització amb DIR3CAIB

#### Objectiu

Veure el resultat de l'última sincronització de les unitats orgàniques amb DIR3CAIB i els canvis que
hi va aplicar, i llançar-ne una de nova.

INVAI treballa amb una còpia de les unitats orgàniques de DIR3CAIB. La sincronització compara
aquesta còpia amb DIR3CAIB i hi aplica els canvis: unitats noves, unitats modificades i unitats que
DIR3CAIB ja no té. Les aplicacions s'assignen a aquestes unitats, així que una còpia antiga pot
oferir unitats extingides i no oferir les noves.

#### Com s'hi accedeix

A [Unitats orgàniques](list.md), feu clic a **Sincronitzar ara**: quan acaba la sincronització,
s'obre aquesta pantalla. Per tornar a la llista, feu clic a **Ut. Orgànica** a la ruta de navegació.

![Pantalla de sincronització amb una última sincronització fallida: inici, fi, resultat, motiu, tipus i qui la va llançar](imgs/sync.webp)

#### Accions disponibles

- **Sincronitzar ara**, a la capçalera: llança una sincronització nova. Mentre dura, el botó diu
  «Sincronitzant…». En acabar, l'avís **Sincronització completada** diu quantes unitats s'han afegit,
  modificat i eliminat, i la pantalla mostra el resultat nou.
- **Filtres dels canvis** (el botó de l'embut de l'apartat **Canvis de l'última sincronització**):
  obre i tanca el **Cercador** dels canvis.

#### Última sincronització

- **Inici**: data i hora en què va començar.
- **Fi**: data i hora en què va acabar, si ja ha acabat.
- **Resultat**: **Correcta**, **Fallida** o **En curs**.
- **Motiu**: per què ha fallat, si el resultat és **Fallida**.
- **Unitats afegides**, **Unitats modificades** i **Unitats eliminades**, si el resultat és
  **Correcta**.
- **Tipus**: **Manual**, si la va llançar una persona, o **Automàtica**.
- **Llançada per**: qui la va llançar, si en consta.

Si la sincronització ha anat bé però no ha trobat res, diu «La sincronització no ha trobat cap
canvi.». Si encara no se n'ha fet cap, «Encara no s'ha fet cap sincronització.».

#### Cerca i filtres

L'apartat **Canvis de l'última sincronització** només surt quan l'última ha estat **Correcta** i ha
canviat alguna unitat. El botó de l'embut obre el **Cercador**, amb un filtre:

- **Tipus de canvi**: **Afegida**, **Modificada** o **Eliminada**. Buit, mostra tots els canvis.

**Cerca** aplica el filtre i **Neteja** el buida i torna a cercar. Sobre la taula, **Filtres
aplicats** mostra el filtre de l'última cerca; la creu el treu i torna a cercar.

#### Taula de resultats

Una fila per unitat afegida o eliminada i una per cada dada que ha canviat d'una unitat modificada:

- **Codi**
- **Unitat orgànica**
- **Canvi**: **Afegida**, **Modificada** o **Eliminada**.
- **Camp**: la dada que ha canviat, només als canvis **Modificada**: **Denominació**,
  **Denominació cooficial**, **Unitat superior**, **Nivell**, **Estat** o **Versió**.
- **Valor anterior** i **Valor nou**: només als canvis **Modificada**. «Sense valor» vol dir que
  abans o després la dada era buida.

**Codi**, **Unitat orgànica** i **Canvi** es poden ordenar fent clic al títol. A sota de la taula es
pot canviar de pàgina i triar quantes files es veuen (10 per defecte). Les files no s'obren.

#### Condicions i permisos

- Aquesta pantalla i la sincronització requereixen el perfil INV_SUPER. Sense aquest perfil, la
  pantalla porta a **Manteniments**.
- Si no es pot consultar l'última sincronització, surt «No s'ha pogut consultar l'última
  sincronització.»; si no es poden carregar els canvis, «No s'han pogut carregar els canvis de la
  sincronització.».
- Si la sincronització falla, surt un error i el resultat queda com a **Fallida**, amb el seu
  **Motiu**.
