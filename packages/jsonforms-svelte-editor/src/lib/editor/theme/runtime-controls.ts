// Runtime forms have their own shadow root and HSL theme tokens. Give their
// editable surfaces the same separation as the inspector's dark inputs.
const controls =
  ":is([data-slot='input'], [data-slot='textarea'], [data-slot='select-trigger'], [data-slot='native-select'])";
const surface = `
  background-color: hsl(var(--secondary));
  color: hsl(var(--foreground));
`;
// The renderer's inline mixed row puts the label inside the selector field.
const mixedValue =
  "[style*='--mixed-label-padding']:not(.mixed-primitive-sr-label)";
const mixedRow = `.flex.flex-row:has(> ${mixedValue}):has(> div > [data-slot='field'] [id$='-input-selector']):has(> div > [data-slot='field'] [data-slot='field-label'])`;

export const runtimeControlStyles = `
${mixedRow} {
  display: grid;
  grid-template-columns: fit-content(60%) minmax(0, 1fr);
  gap: 0.5rem;
}
${mixedRow} > :first-child {
  display: contents;
}
${mixedRow} > :first-child > [data-slot='field'] {
  display: grid;
  grid-column: 1;
  grid-row: 1 / span 2;
  grid-template-rows: subgrid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
}
${mixedRow} > :first-child > [data-slot='field']:has(> p) {
  grid-row-end: span 3;
}
${mixedRow} > ${mixedValue} {
  grid-column: 2;
  grid-row: 2;
}

:host([data-mode='dark']) ${controls} { ${surface} }
:host([data-mode='dark']) ${controls}:not([aria-invalid='true']):not(:focus-within) { border-color: hsl(var(--muted-foreground) / 0.4); }
@media (prefers-color-scheme: dark) {
  :host([data-mode='system']) ${controls} { ${surface} }
  :host([data-mode='system']) ${controls}:not([aria-invalid='true']):not(:focus-within) { border-color: hsl(var(--muted-foreground) / 0.4); }
}
`;
