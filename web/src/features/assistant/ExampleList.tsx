import type { Example } from './examples.ts';

export interface ExampleListProps {
  examples: Example[];
  onChoose: (example: Example) => void;
}

/** Shown before anything was said. A tap writes it in the field. */
export const ExampleList = ({ examples, onChoose }: ExampleListProps) => (
  <ul className="grid justify-items-start gap-2" aria-label="Examples">
    {examples.map(example => (
      <li key={`${example.text}${example.name}`} className="max-w-full">
        <button
          type="button"
          onClick={() => onChoose(example)}
          className="min-h-11 rounded-md border px-4 py-2 text-left text-sm hover:bg-accent"
        >
          {example.name && <span className="text-muted-foreground">{example.name} </span>}
          {example.text}
        </button>
      </li>
    ))}
  </ul>
);
