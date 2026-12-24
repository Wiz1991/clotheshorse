// How the search for clothes looks: what it may cost, and which shops come first. Country, department and sizes are under You.
import { type KeyboardEvent, useState } from 'react';
import type { Settings } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_BOX, FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { NumberInput } from '../garment/form/NumberInput.tsx';

const LONGEST_NAME = 80;
const MOST_SHOPS = 40;

/** "https://www.arket.com/men" becomes "arket.com". */
const cleanShopName = (text: string) =>
  text
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/.*$/, '')
    .slice(0, LONGEST_NAME);

/** The list of shops, and the name that is being typed for it. */
function useShopList(saved: string[]) {
  const [shops, setShops] = useState(saved);
  const [typed, setTyped] = useState('');
  /** Gives back the list with what was typed, so that Save does not lose a name nobody pressed Add for. */
  const add = () => {
    const shop = cleanShopName(typed);
    setTyped('');
    const isListed = shops.some(other => other.toLowerCase() === shop.toLowerCase());
    if (!shop || isListed) {
      return shops;
    }
    const longer = [...shops, shop];
    setShops(longer.slice(0, MOST_SHOPS));
    return longer;
  };
  const remove = (shop: string) => setShops(shops.filter(other => other !== shop));
  return { shops, typed, setTyped, add, remove };
}

export interface SearchPreferencesProps {
  settings: Settings;
  close: () => void;
}

export function SearchPreferences({ settings, close }: SearchPreferencesProps) {
  const { act } = useApp();
  const [budget, setBudget] = useState(settings.budget);
  const [isSaving, setIsSaving] = useState(false);
  const list = useShopList(settings.shops);
  const save = async () => {
    const shops = list.add();
    setIsSaving(true);
    // null clears the budget on the server
    const answer = await act('PATCH', '/api/settings', { budget: budget || null, shops }, 'Saved');
    setIsSaving(false);
    if (answer) {
      close();
    }
  };
  return (
    <Sheet title="Budget and shops" close={close}>
      <form
        className="grid gap-5"
        onSubmit={event => {
          event.preventDefault();
          save();
        }}
      >
        <div className="w-1/2">
          <Field label={`Max price, ${settings.currency}`}>
            <NumberInput
              className={FIELD_BOX}
              value={budget}
              onChange={setBudget}
              placeholder="No limit"
            />
          </Field>
        </div>
        <ShopList list={list} />
        <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3">
          <Button type="button" variant="outline" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" disabled={isSaving}>
            Save
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function ShopList({ list }: { list: ReturnType<typeof useShopList> }) {
  /** Enter adds the shop and does not send the form. */
  const addOnEnter = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      list.add();
    }
  };
  return (
    <div className="grid gap-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="Shops first">
            <Input
              value={list.typed}
              maxLength={LONGEST_NAME}
              autoComplete="off"
              autoCapitalize="none"
              placeholder="arket.com"
              className={FIELD_HEIGHT}
              onChange={event => list.setTyped(event.target.value)}
              onKeyDown={addOnEnter}
            />
          </Field>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => list.add()}>
          Add
        </Button>
      </div>
      {list.shops.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {list.shops.map(shop => (
            <ShopChip key={shop} shop={shop} onRemove={() => list.remove(shop)} />
          ))}
        </div>
      )}
    </div>
  );
}

const ShopChip = ({ shop, onRemove }: { shop: string; onRemove: () => void }) => (
  <span className="inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9">
    {shop}
    <button
      type="button"
      className="-my-px grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9"
      aria-label={`Remove ${shop}`}
      onClick={onRemove}
    >
      <Icon name="close" size={14} />
    </button>
  </span>
);
