// How to wash some garments on the machine that is on file: what to select, how to dry, and the page of the manual that says so.
import { dryOf, washes, type Wash } from '../../../../shared/washing.ts';
import { useApp } from '../../lib/store.tsx';
import { Icon } from '../kit.tsx';
import { Strip } from '../PlanBits.tsx';
import { manualPage, Settings } from '../WashBits.tsx';

function Load({ load }: { load: Wash }) {
  const { s } = useApp();
  const page = load.set?.programme.page;
  const manual = page ? manualPage(s.machine, page) : undefined;
  const drying = dryOf(load).join(' · ');
  return (
    <section aria-label={load.name} className="grid gap-3 rounded-lg border px-4 py-3">
      <Strip items={load.items} row />
      <Settings w={load} />
      {drying && (
        <p className="flex items-center gap-2 text-sm">
          <Icon k="dry" size={18} />
          {drying}
        </p>
      )}
      {load.check && <p className="text-[13px] text-warn">Check the programme on the machine</p>}
      {manual && (
        <a href={manual} target="_blank" rel="noreferrer" className="justify-self-start text-[13px]">
          Manual, page {page}
        </a>
      )}
    </section>
  );
}

export function WashCard({ ids }: { ids: string[] }) {
  const { s, byId } = useApp();
  const items = ids.flatMap(id => byId(id) ?? []);
  const loads = washes(items, s.machine, s.settings);
  return loads.map(load => <Load key={load.id} load={load} />);
}
