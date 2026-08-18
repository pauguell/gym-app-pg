# Default to one series row when registering a new exercise

When opening the registration flow, the detail form should show a single empty series row by default instead of three. The "+ Afegir sèrie" button remains available to add more rows.

## Changes

- `src/components/gym/LogForm.tsx`: change the initial `rows` state from three empty rows to one empty row.
- No changes to the "+ Afegir sèrie" button, validation, or save logic.
- No database or backend changes.

## Verification

- Build passes.
- Opening the registration flow and reaching the detail step shows one empty series row.
- The "+ Afegir sèrie" button still adds rows correctly.
