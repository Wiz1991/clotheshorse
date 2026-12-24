import { useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { isSameLook } from './looks.ts';
import { NameOutfitSheet } from './NameOutfitSheet.tsx';

export interface SaveOutfitButtonProps {
  items: Item[];
  className?: string;
}

/** Says so when it is saved already. */
export function SaveOutfitButton({ items, className }: SaveOutfitButtonProps) {
  const { s: state } = useApp();
  const [isNaming, setIsNaming] = useState(false);
  const ids = items.map(item => item.id);
  const isSaved = state.outfits.some(outfit => isSameLook(outfit.ids, ids));
  if (state.role === 'tablet' || ids.length < 2) {
    return null;
  }
  return (
    <>
      <Button
        variant="outline"
        className={className}
        disabled={isSaved}
        onClick={() => setIsNaming(true)}
      >
        <Icon name={isSaved ? 'ok' : 'heart'} size={18} />
        {isSaved ? 'Saved' : 'Save outfit'}
      </Button>
      {isNaming && <NameOutfitSheet items={items} close={() => setIsNaming(false)} />}
    </>
  );
}
