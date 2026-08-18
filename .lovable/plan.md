# Millorar la pàgina inicial d'accés

## Objectiu
Eliminar la pantalla intermèdia "Entra al teu entrenament" i fer que, sense sessió, la primera pantalla sigui directament "Accedeix al teu compte". A més, treure l'opció d'iniciar sessió amb Google, deixant només l'accés per correu i contrasenya.

## 1. Eliminar la pantalla intermèdia
A `src/routes/index.tsx`, quan no hi ha usuari, ara es mostra una pàgina amb el títol "Entra al teu entrenament" i un botó "Iniciar sessió".

Canvi: substituir aquest bloc per una redirecció automàtica a `/auth`. Així, qui entri sense sessió veurà directament el formulari d'accés. Mentre es comprova la sessió es manté l'skeleton actual (evita parpelleigs).

## 2. Treure l'opció de Google
A `src/routes/auth.tsx` hi ha el botó "Continuar amb Google". S'eliminarà aquest botó i el separador "o" que hi ha sota, deixant només les pestanyes d'inici de sessió i creació de compte per correu.

Canvi: eliminar el botó de Google, el separador i la importació del mòdul `lovable` si ja no es fa servir enlloc més de la pàgina.

## Fitxers afectats
- `src/routes/index.tsx` — redirecció a `/auth` quan no hi ha sessió; eliminar el bloc de la pantalla intermèdia.
- `src/routes/auth.tsx` — eliminar el botó "Continuar amb Google" i el separador.

## Comprovació
- Sense sessió → l'app va directa a "Accedeix al teu compte".
- Tancar sessió → torna directament a la pantalla d'accés.
- Login amb correu → segueix funcionant igual.
- El botó de Google i el separador "o" ja no apareixen.
