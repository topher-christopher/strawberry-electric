import { labelLines } from './movies';

/** A movie title on a label, squeezed to fit (two lines when it's long). */
export function LabelTitle({ text, x, y, width, size, color }: { text: string; x: number; y: number; width: number; size: number; color: string }) {
  const lines = labelLines(text.toUpperCase());
  const fs = lines.length > 1 ? size * 0.8 : size;
  return (
    <>
      {lines.map((line, i) => {
        // Bungee runs about 0.7em a letter: squeeze anything that would overflow.
        const natural = line.length * fs * 0.7;
        return (
          <text
            key={i}
            x={x}
            y={y + (lines.length > 1 ? (i - 0.5) * fs * 1.05 : 0)}
            fontSize={fs}
            fontWeight={800}
            fill={color}
            fontFamily="Bungee, system-ui"
            dominantBaseline="middle"
            {...(natural > width ? { textLength: width, lengthAdjust: 'spacingAndGlyphs' } : {})}
          >
            {line}
          </text>
        );
      })}
    </>
  );
}
