# Millorar la pàgina inicial d'accés

## Objectiu
Eliminar la pantalla intermèdia "Entra al teu entrenament" i fer que, sense sessió, la primera pantalla sigui directament "Accedeix al teu compte". A més, treure l'opció d'iniciar sessió amb Google, deixant només l'accés per correu i contrasenya.

## 1. Eliminar la pantalla intermèdia
A `src/routes/index.tsx`, quan no hi ha usuari, ara es mostra una pàgina amb el títol "Entra al teu entrenament" i un botó "Iniciar sessió".

Canvi: substituir aquest bloc per una redirecció automàtica a `/auth`. Així, qui entri sense sessió veurà directament el formulari d'accés. Mentre es comprova la sessió es manté l'skeleton actual (evita parpelleigs).

## Fitxers afectats
- `src/routes/index.tsx` — redirecció a `/auth` quan no hi ha sessió; eliminar el bloc de la pantalla intermèdia.

## Comprovació
- Sense sessió → l'app va directa a "Accedeix al teu compte".
- Tancar sessió → torna directament a la pantalla d'accés.
- Login amb correu → segueix funcionant igual.
