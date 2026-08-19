# Millores als filtres de l'Anàlisi

## Objectiu
Afegir dues millores de UX a la secció de filtres de la pestanya **Anàlisi**:

1. **Seleccionar tots els exercicis d'un grup muscular** amb un sol botó.
2. **Plegar/desplegar el panell de filtres** per accedir més ràpidament als gràfics.

## Canvis previstos

### 1. Botó "Seleccionar tots"
- Ubicació: a la capçalera de la fila de "chips" d'exercicis, al costat del botó "Netejar".
- Només visible quan hi ha exercicis mostrats per al grup muscular seleccionat.
- Text: "Tots".
- Acció: afegir tots els `id` dels `visibleExercises` a `exerciseIds` (sense duplicats).
- Si ja estan tots seleccionats, el botó es deshabilita o canvia d'estil.

### 2. Panell plegable de filtres
- Afegir un estat local `filtersOpen` (`boolean`, per defecte `true`).
- A la capçalera del `Card` de filtres, afegir un botó de plegat/desplegat amb una icona (`ChevronDown` / `ChevronUp` o `PanelTopClose` / `PanelTopOpen`).
- Quan `filtersOpen` sigui `false`, amagar el contingut del filtre (grups musculars i exercicis) i mostrar només un resum breu, p. ex.: "Filtres actius: 3 exercicis" o "Tots els grups".
- Mantenir el `Tabs` de Rècords/Evolució/Distribució visible just a sota del panell de filtres, sense dependre de l'estat de plegat.

## Fitxers a modificar
- `src/components/gym/Analysis.tsx`

## No es tocarà
- Lògica de càlcul de rècords, evolució 1RM ni distribució muscular.
- Altres pestanyes (`Calendari`, `Exercicis`).
- Base de dades ni API.
