import { staticFile } from 'remotion';

interface FontSpec { family: string; weights: number[] }

const fontSpecs: FontSpec[] = [
  { family: 'Space Grotesk', weights: [500, 700] },
  { family: 'Inter', weights: [400, 500, 600, 800] },
];

export const fontFaces = fontSpecs
  .flatMap((spec) =>
    spec.weights.map(
      (weight) => `
@font-face {
  font-family: '${spec.family}';
  font-weight: ${weight};
  font-display: swap;
  src: url('${staticFile(`fonts/${spec.family.replace(' ', '')}-${weight}.woff2`)}') format('woff2');
}`
    )
  )
  .join('\n');
