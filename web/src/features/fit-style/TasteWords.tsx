import { Icon } from '../../components/ui/Icon.tsx';

/** What pictures of looks have in common, and how to wear that. */
export const TasteWords = ({ words, onYou }: { words: string; onYou: string[] }) => (
  <>
    <p className="max-w-prose text-sm">{words}</p>
    {onYou.length > 0 && (
      <ul className="mt-3 grid gap-2 text-sm">
        {onYou.map(tip => (
          <li key={tip} className="flex items-start gap-2">
            <Icon name="ok" size={16} />
            {tip}
          </li>
        ))}
      </ul>
    )}
  </>
);
