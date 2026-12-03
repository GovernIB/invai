### Informe d'aplicacions

#### Objectiu

Treure una llista d'aplicacions amb les dades de qualsevol pestanya de la fitxa, filtrar-la per
aquestes dades i exportar-la a un fitxer CSV.

#### Com s'hi accedeix

Al menú lateral, trieu **Informes**. La pantalla s'obre amb el **Cercador** desplegat i la taula
amb les aplicacions actives.

![Informe d'aplicacions amb el Cercador obert, el filtre aplicat de l'Estat i tres aplicacions d'exemple a la taula](imgs/applications.webp)

#### Accions disponibles

- **Cerca ràpida**: busca mentre escriviu, sense prémer <kbd>Intro</kbd>, i torna a la primera
  pàgina. La creu del quadre l'esborra.
- **Filtres** (el botó de l'embut): obre i tanca el **Cercador**.
- **Mostra / oculta columnes**: tria les columnes de la taula i del fitxer exportat.
- **Exporta l'informe a CSV** (el botó del full de càlcul): descarrega un fitxer CSV amb les
  aplicacions de l'última cerca, en l'ordre de la taula i amb les columnes que es veuen. En passar-hi
  el ratolí, el botó diu «Exporta excel (.xls)», però el fitxer és CSV i s'obre amb Excel.

Si la cerca no ha trobat cap aplicació, en lloc de descarregar el fitxer surt l'avís «No hi ha cap
aplicació per exportar amb els filtres aplicats.».

#### Cerca i filtres

El **Cercador** té dues parts. A dalt, els filtres de l'aplicació:

- **Prefix**
- **Nom de l'aplicació**
- **Descripció**
- **Dades incompletes**: si l'activeu, mostra només les aplicacions que tenen alguna secció de la
  fitxa per completar.
- **Categories**
- **Sistemes d'informació**
- **Àmbits**
- **Comissions informàtiques**
- **Unitats administratives**: escriviu part del nom o del codi de la unitat i trieu-la de la llista.
- **Responsables**: escriviu part del nom i trieu la persona de la llista.
- **Servidors**
- **Bases de dades**
- **Entorns**
- **Estat**: **Actiu** per defecte, així que l'informe mostra només les aplicacions actives.
  Buideu-lo per veure-les totes.

Als filtres de llista podeu triar més d'un valor; l'informe mostra les aplicacions que en tenen
algun. Als filtres on cal triar de la llista (**Unitats administratives**, **Responsables** i
**Autoritzats**), el text escrit sense triar res no compta. Mentre es busca, a sota del camp surt
«Cercant…», i si no hi ha coincidències, «Sense resultats».

**Més filtres**, al peu del **Cercador**, mostra un apartat per a cada pestanya de la fitxa. Feu clic
al títol d'un apartat per desplegar-lo; les seves opcions es carreguen la primera vegada que
l'obriu. El número al costat del títol diu quants filtres d'aquell apartat teniu aplicats.

![Més filtres amb un apartat per pestanya i l'apartat Desenvolupament desplegat](imgs/more-filters.webp)

- **Responsables i autoritzats**:
  - **Tipus de responsable**
  - **Responsable (nom o correu)**
  - **Autoritzats**: escriviu part del nom i trieu la persona de la llista.
  - **Autoritzat (nom o correu)**
- **Sistemes i bases de dades**:
  - **Sistemes**
  - **Sistema (servidor, instància o versió)**
  - **Base de dades (servidor, entorn o servei)**
- **Desenvolupament**:
  - **Amb dades de desenvolupament**: **Sí** o **No**.
  - **Proveïdor**
  - **Tecnologia**
- **Seguretat**:
  - **Proveïdors d'identitat**
  - **Matèries ENS**
  - **Tractaments de dades personals**
  - **Tipus de mesura**
  - **Requisits ENS**
  - **Mesura (tipus o requisit)**
  - **Nivells de risc**
  - **Àmbits de risc**
  - **Risc (àmbit o nivell)**
  - **Nom del rol**
  - **Sistema del rol**
  - **Rol (nom o descripció)**
  - **Contextos web**
  - **Àmbits del context web**
  - **URL del context web**
  - **Context web (nom, àmbit o URL)**
- **Accessibilitat**:
  - **Amb dades d'accessibilitat**: **Sí** o **No**.
- **Dades**:
  - **Amb dades obertes o de reutilització**: **Sí** o **No**.
- **Integració**:
  - **Amb connexions d'integració**: **Sí** o **No**.
  - **Sistemes externs**
  - **Tecnologies d'integració**
- **Documentació**:
  - **Títol del document**
  - **Categories de document**
  - **Subcategories de document**
  - **Estats del document**
  - **Tipus de fitxer**
  - **Títol de l'enllaç**
  - **Descripció de l'enllaç**
  - **Categories d'enllaç**
  - **URL de l'enllaç**

**Amaga més filtres** torna a plegar aquests apartats sense treure els filtres que hi heu posat.

**Cerca** aplica els filtres i **Neteja** els torna als valors inicials i torna a cercar. El número
sobre l'embut indica quants filtres es van aplicar a l'última cerca; per l'**Estat**, hi surt un
**1** des del principi.

Sobre la taula, **Filtres aplicats** mostra cada filtre de l'última cerca amb el seu valor. La creu
d'un filtre el treu i torna a cercar. Més detalls a
[Trucs de la interfície](../getting-started/interface-tips.md).

#### Taula de resultats

Una fila per aplicació. Columnes que es veuen per defecte:

- **Codi**
- **Prefix**
- **Nom**
- **Categoria**
- **Camp**
- **Unitat orgànica**
- **Estat**, que només es veu quan buideu el filtre **Estat**.
- **Responsables**
- **Sistemes**
- **Bases de dades**
- **Tecnologies**

**Codi** i **Nom** no es poden amagar. Amb **Mostra / oculta columnes** podeu afegir qualsevol altra
dada de la fitxa, agrupada com a la fitxa:

- Aplicació: **Id**, **Descripció**, **Data de caducitat**, **Discrepància DIR3**,
  **Tipus de sistema** i **Comissió**.
- Responsables: **Autoritzats**.
- Sistemes i BD: **Observacions sistemes i BD**.
- Desenvolupament: **Entorn de desenvolupament**, **Modalitat**, **Codi de desenvolupament**,
  **Adaptació a l'estàndard**, **Data de revisió**, **Observacions desenvolupament** i
  **Proveïdors**.
- Seguretat: **Observacions seguretat**, **Classificacions ENS**, **Mesures de seguretat**,
  **Riscos**, **Rols** i **Contextos web**.
- Accessibilitat: **Compliment accessibilitat**, **Segment de classificació**, **URL pública**,
  **Aplicació mòbil**, **Nom de l'aplicació mòbil**, **Contingut no accessible**,
  **Observacions accessibilitat** i **Caducitat accessibilitat**.
- Dades: **Observacions dades**, **URL Open Data** i **URL Reutilització**.
- Integració: **Observacions integració** i **Connexions**.
- Documentació: **Documents** i **Enllaços**.

Les columnes amb diversos registres, com **Responsables** o **Tecnologies**, en mostren un per línia.
Les columnes amb fletxes al títol es poden ordenar fent-hi clic. A sota de la taula es pot canviar de
pàgina i triar quantes files es veuen (10 per defecte).

Per obrir una aplicació, feu un clic a la fila, o situeu-vos-hi amb <kbd>Tab</kbd> i premeu
<kbd>Intro</kbd>: s'obre la seva fitxa, a la pestanya **General**. Els tres punts del final de la
fila obren el menú amb l'opció **Consulta**, que fa el mateix.

#### Condicions i permisos

- Cadascú veu només les columnes i els filtres de les pestanyes de la fitxa que pot consultar:
  Responsables, Sistemes i BD, Desenvolupament, Seguretat, Accessibilitat, Dades i Integracions. Un
  apartat de **Més filtres** sense cap filtre disponible no surt. Les dades de l'aplicació i la
  Documentació són per a tothom.
- Els filtres **Responsables** i **Autoritzats**, que trien persones d'una llista, només surten a
  qui pot modificar els responsables. La resta pot cercar-los amb **Responsable (nom o correu)** i
  **Autoritzat (nom o correu)**.
- Si l'informe no es pot carregar, surt l'avís «No s'ha pogut carregar l'informe.»; si falla
  l'exportació, «No s'ha pogut exportar l'informe.».
