// One form for everything known about a garment. Used to edit an item and to review something that is about to be added.
import { type ReactNode, useEffect, useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../../components/ui/accordion.tsx';
import { AfterWearingLine, CareFields } from './CareFields.tsx';
import { MainFields } from './MainFields.tsx';
import { OtherFields } from './OtherFields.tsx';
import { StyleFields } from './StyleFields.tsx';
import {
  type GarmentFormOptions,
  type GarmentFormState,
  useGarmentForm,
} from './use-garment-form.ts';

/** The fields that are folded away under More. */
const FOLDED_FIELDS = [
  'care',
  'code',
  'after',
  'f',
  'warm',
  'pattern',
  'texture',
  'bought',
  'store',
  'url',
  'notes',
  'tags',
];

/** Opens by itself when a field inside asks for a look. */
function useFold({ needsCheck }: GarmentFormState) {
  const hiddenDoubts = FOLDED_FIELDS.filter(needsCheck).join();
  const [isOpen, setIsOpen] = useState(!!hiddenDoubts);
  useEffect(() => {
    if (hiddenDoubts) {
      setIsOpen(true);
    }
  }, [hiddenDoubts]);
  return [isOpen, setIsOpen] as const;
}

export interface GarmentFormProps extends GarmentFormOptions {
  /** Sizes the shop sells. */
  sizes?: string[];
  /** Goes under Material. */
  extra?: ReactNode;
  /** It has a page of its own, where the tags, the notes and what happens after wearing are changed directly, so they are not here a second time. */
  hasOwnPage?: boolean;
}

export function GarmentForm({ sizes, extra, hasOwnPage, ...options }: GarmentFormProps) {
  const form = useGarmentForm(options);
  const [isOpen, setIsOpen] = useFold(form);
  return (
    <div className="grid gap-2">
      <MainFields form={form} sizes={sizes} extra={extra} />
      <Accordion
        type="single"
        collapsible
        value={isOpen ? 'more' : ''}
        onValueChange={opened => setIsOpen(!!opened)}
        className="mt-3 border-t"
      >
        <AccordionItem value="more" className="border-b!">
          <AccordionTrigger className="items-center py-4 font-normal hover:no-underline">
            More
          </AccordionTrigger>
          <AccordionContent className="grid gap-5 px-px pb-6">
            <div className="grid gap-2">
              <CareFields form={form} />
              {!hasOwnPage && <AfterWearingLine form={form} />}
            </div>
            <StyleFields form={form} />
            <OtherFields form={form} hasOwnPage={hasOwnPage} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
