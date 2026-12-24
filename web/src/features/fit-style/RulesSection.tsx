import { ruleName as nameRule } from '../../../../shared/stylist.ts';
import type { StyleRule } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useLook } from './use-look.ts';

/** What they never want to wear, and what they want more of. */
export function RulesSection({ onAdd }: { onAdd: () => void }) {
  const { look, save } = useLook();
  const rules = look.rules ?? [];
  const remove = (id: string) => save({ rules: rules.filter(rule => rule.id !== id) }, 'Removed');
  return (
    <section>
      <SectionHeading title="Likes and dislikes">
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Icon name="plus" size={16} />
          Add
        </Button>
      </SectionHeading>
      {rules.length > 0 && (
        <ul className="divide-y border-y">
          {rules.map(rule => (
            <RuleRow key={rule.id} rule={rule} onRemove={() => remove(rule.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RuleRow({ rule, onRemove }: { rule: StyleRule; onRemove: () => void }) {
  const name = nameRule(rule);
  const isLoved = rule.say === 'love';
  return (
    <li className="flex min-h-12 items-center gap-3 text-sm">
      <Icon name={isLoved ? 'up' : 'down'} size={18} />
      <span className="flex-1">
        {name}
        <span className="sr-only">{isLoved ? ', more of this' : ', never'}</span>
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Remove ${name.toLowerCase()}`}
        onClick={onRemove}
      >
        <Icon name="close" size={16} />
      </Button>
    </li>
  );
}
