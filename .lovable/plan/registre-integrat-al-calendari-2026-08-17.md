# Registre integrat al calendari

Eliminar la pestanya "Registrar" i moure tota la funcionalitat de registrar/eliminar dins la vista de calendari, lligada al dia seleccionat.

## Com quedarà

- Pestanyes: **Calendari** i **Anàlisi** (2 en lloc de 3).
- A la targeta del dia seleccionat (dreta del calendari):
  - Els exercicis fets aquell dia, agrupats com ara, amb un botó d'esborrar (icona paperera) a cada sèrie.
  - Si no hi ha res: es manté el missatge "Dia de descans".
  - A sota, un botó **"Registrar exercici / sèries"** que obre el formulari.
- El formulari apareix dins la mateixa targeta (desplegable), amb la data ja fixada al dia seleccionat (sense camp de data manual).
- Es manté tot: triar exercici existent o crear-ne un de nou amb categoria, files de pes/reps/durada, afegir/treure files, últim registre de l'exercici, i missatges toast.
- Després de guardar o esborrar, el dia s'actualitza automàticament.

## Detalls tècnics

- `CalendarView.tsx`: afegir estat `showForm`, botó d'eliminar per sèrie (mutació `deleteSet` + `invalidateQueries`), i renderitzar `<LogForm date={selected} />` sota la llista.
- `LogForm.tsx`: acceptar props `date` (controlada externament) i `onDone`; amagar el selector de data quan ve del calendari. Cap canvi a `src/lib/gym.ts`.
- `routes/index.tsx`: treure la pestanya "Registrar" i els imports de `DeleteList`/`LogForm`; graella de pestanyes a 2 columnes.
- `DeleteList.tsx` queda sense ús: s'elimina el fitxer (la cerca global d'esborrat desapareix; l'esborrat es fa des del dia al calendari).

Format visual, colors i tipografia actuals es mantenen sense canvis.
