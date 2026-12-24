import { useMemo } from 'react';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { useApp } from '../../lib/store.tsx';
import { CheckForm } from './CheckForm.tsx';
import { CheckResult } from './CheckResult.tsx';
import { judgeSizes } from './judge-sizes.ts';
import { ProductCard } from './ProductCard.tsx';
import { ProductMatches } from './ProductMatches.tsx';
import { createProductItem } from './product-item.ts';
import { useShopCheck } from './use-shop-check.ts';

/** Is it worth buying? From a product page; a pasted size chart or typed numbers say at least whether it fits. */
export function ShopCheck() {
  const { s: state } = useApp();
  const check = useShopCheck();
  const { draft, page } = check;
  const verdict = judgeSizes(draft, state);
  const selected = verdict?.selected;
  const name = page ? draft.name.trim() : '';
  const product = useMemo(
    () =>
      createProductItem({
        type: draft.type,
        name,
        size: selected?.size ?? '',
        fit: selected?.fit,
        about: page?.about?.item,
      }),
    [draft.type, name, selected?.size, selected?.fit, page?.about],
  );
  return (
    <section aria-label="Check" className="scroll-mt-20">
      <SectionHeading title="Check">
        <SegmentedControl
          label="What to check"
          value={draft.mode === 'link' ? 'link' : 'chart'}
          onChange={mode => check.change({ mode })}
          options={[
            ['link', 'Shop link'],
            ['chart', 'Size chart'],
          ]}
        />
      </SectionHeading>
      <div className="grid gap-6">
        <CheckForm check={check} />
        {page && <ProductCard page={page} name={name} url={check.url} size={selected?.size} />}
        <div ref={check.resultRef} className="grid gap-6 empty:hidden" aria-live="polite">
          {verdict && <CheckResult check={check} verdict={verdict} product={product} name={name} />}
        </div>
        {page?.about?.item.hex && check.isTypeKnown && <ProductMatches product={product} />}
      </div>
    </section>
  );
}
