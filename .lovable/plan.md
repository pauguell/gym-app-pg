# Mostrar el nom de l'usuari a sobre del títol

## Problema
A la capçalera de l'app, just a sobre del títol "GYM HUB", apareix el text estàtic "Pau Güell". L'usuari vol que es mostri el seu nom real, i que per defecte s'usi el correu amb què ha iniciat sessió.

## Solució
Canviar `src/routes/index.tsx` perquè el text superior no estigui escrit a mà, sinó que es llegeixi de l'objecte `user` retornat per `useAuth`.

- Ordre de preferència per al nom mostrat:
  1. `user.user_metadata.name`
  2. `user.user_metadata.full_name`
  3. `user.email` (fallback per defecte)

- Això cobreix usuaris d'email/password (només tenen email) i usuaris d'OAuth (que poden tenir `name` o `full_name`).

## Fitxers afectats
- `src/routes/index.tsx` — substituir "Pau Güell" per la funció/derivació del nom de l'usuari.

## Prova
1. Iniciar sessió amb un usuari d'email/password → ha de mostrar el correu.
2. Iniciar sessió amb Google/OAuth → ha de mostrar el nom complet si el proveïdor el facilita.

## Canvis que NO s'han de fer
- No cal modificar la base de dades ni afegir una taula de perfils: el nom es desa a `user_metadata` de Supabase Auth. A més, l'usuari podrà editar el seu nom des de dins l'app (clicant el nom a la capçalera s'obre un petit diàleg per canviar-lo), i es desa amb `supabase.auth.updateUser({ data: { name } })`. Funciona igual tant si ha entrat amb email com amb Google/OAuth; si l'esborra, es torna a mostrar el correu.
- No cal canviar la resta de la capçalera ni els pestanyes.
