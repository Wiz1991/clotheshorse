import { type FormEvent, useState } from 'react';
import type { Settings } from '../../../../../shared/types.ts';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../../components/ui/accordion.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { SegmentedControl } from '../../../components/ui/SegmentedControl.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { useList } from '../../../lib/list.ts';
import { useApp } from '../../../lib/store.tsx';
import { SettingButton, TOUCH_HEIGHT } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { SheetNote } from './SheetParts.tsx';
import { readShopDomain } from './setting-text.ts';
import { useSaveSettings } from './use-save-settings.ts';

const FREQUENCIES: [Settings['mailEvery'], string][] = [
  ['never', 'Off'],
  ['weekly', 'Weekly'],
  ['daily', 'Daily'],
];

/** What is read in the order emails. */
export function GmailSheet({ close }: { close: () => void }) {
  const { s: state, act } = useApp();
  const save = useSaveSettings();
  const findPastOrders = async () => {
    if (await act('POST', '/api/mail/scan', { months: 24 }, 'Searching')) {
      close();
    }
  };
  const disconnect = async () => {
    if (await act('DELETE', '/api/google/mail', undefined, 'Gmail disconnected')) {
      close();
    }
  };
  return (
    <Sheet title="Gmail" close={close}>
      <SettingRows>
        <SettingRow title="New orders">
          <SegmentedControl
            label="New orders"
            value={state.settings.mailEvery}
            onChange={mailEvery => save({ mailEvery })}
            options={FREQUENCIES}
          />
        </SettingRow>
        <SettingRow title="Past orders" note="Last 2 years">
          <SettingButton label="Find past orders" onClick={findPastOrders}>
            Find
          </SettingButton>
        </SettingRow>
      </SettingRows>
      <MailShops />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SheetNote>Only emails from these shops are read.</SheetNote>
        <SettingButton label="Disconnect Gmail" onClick={disconnect}>
          Disconnect
        </SettingButton>
      </div>
    </Sheet>
  );
}

function MailShops() {
  const { s: state } = useApp();
  const save = useSaveSettings();
  const [shops, changeShops] = useList(state.settings.mailShops, (mailShops, message) =>
    save({ mailShops }, message),
  );
  const add = (shop: string) => {
    if (!shops.includes(shop)) {
      changeShops(list => [...list.filter(other => other !== shop), shop], 'Shop added');
    }
  };
  const remove = (shop: string) =>
    changeShops(list => list.filter(other => other !== shop), 'Shop removed');
  return (
    <Accordion type="single" collapsible className="border-y">
      <AccordionItem value="shops">
        <AccordionTrigger className="font-normal">
          <span>
            Shops <span className="text-muted-foreground">{shops.length}</span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="grid gap-3 p-1 pb-4">
          <AddShopForm onAdd={add} />
          <ul className="max-h-72 divide-y overflow-y-auto border-y">
            {shops.map(shop => (
              <li key={shop} className="flex items-center justify-between gap-3 py-0.5 text-sm">
                {shop}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="Remove"
                  aria-label={`Remove ${shop}`}
                  onClick={() => remove(shop)}
                >
                  <Icon name="close" size={16} />
                </Button>
              </li>
            ))}
          </ul>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function AddShopForm({ onAdd }: { onAdd: (shop: string) => void }) {
  const [text, setText] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const shop = readShopDomain(text);
    if (!shop) {
      return;
    }
    setText('');
    onAdd(shop);
  };
  return (
    <form className="flex gap-2" onSubmit={submit}>
      <Input
        className={TOUCH_HEIGHT}
        value={text}
        onChange={event => setText(event.target.value)}
        placeholder="shop.com"
        aria-label="Shop address"
        autoCapitalize="none"
        spellCheck={false}
      />
      <Button variant="outline" size="sm" disabled={!text.trim()}>
        Add
      </Button>
    </form>
  );
}
