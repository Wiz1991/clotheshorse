// #you. Everything about the person: sizes, style, photos of them with what they tried on, and the settings. A laptop has the list beside the page; on a phone #you is the list and each line opens a page.

import { type ReactNode } from 'react';
import { type TryOn } from '../../../../shared/types.ts';
import { DepartmentControl } from '../../components/DepartmentControl.tsx';
import { Page } from '../../components/Page.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { able } from '../../lib/words.ts';
import { BodyForm } from '../body/BodyForm.tsx';
import { BodyPhotos } from '../body/BodyPhotos.tsx';
import { StudioPhoto } from '../body/StudioPhoto.tsx';
import { TakePhotos } from '../body/TakePhotos.tsx';
import { BestFits } from '../fit/BestFits.tsx';
import { UnitSwitch } from '../fit/UnitSwitch.tsx';
import { FitStyleScreen } from '../fit-style/FitStyleScreen.tsx';
import { TriedOn } from '../try-on/TriedOn.tsx';
import { listOwnTryOns } from '../try-on/try-ons.ts';
import { SettingsSection } from './settings/SettingsSection.tsx';
import type { SettingsSheetName } from './settings/setting-types.ts';
import { useSaveSettings } from './settings/use-save-settings.ts';
import { UsualSizes } from './UsualSizes.tsx';
import {
  findSection,
  SECTION_GROUPS,
  SECTION_TITLES,
  type SectionName,
  summariseSection,
} from './you-sections.ts';

interface TitledSectionProps {
  title: string;
  /** Stands at the other end of the heading. */
  action?: ReactNode;
  children: ReactNode;
}

const TitledSection = ({ title, action, children }: TitledSectionProps) => (
  <section aria-label={title}>
    <SectionHeading title={title}>{action}</SectionHeading>
    {children}
  </section>
);

/** Photos of the person, and what they tried on. */
function PhotosSection() {
  const { s: state } = useApp();
  const tryOns = listOwnTryOns(state);
  const canTryOn = able(state, 'tryon');
  return (
    <div className="grid gap-8">
      <section aria-label="Your photos" className="grid gap-3">
        <h2 className="sr-only">Your photos</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-[15px] text-muted-foreground">
            Fitted clothes, plain wall, daylight. Phone at waist height, 3 m away. They stay on your
            server until you ask for a try-on or advice.
          </p>
          <TakePhotos />
        </div>
        <BodyPhotos />
      </section>
      {canTryOn && (
        <TitledSection title="Studio photo">
          <StudioPhoto />
        </TitledSection>
      )}
      {(canTryOn || tryOns.length > 0) && (
        <TitledSection title="Tried on" action={canTryOn && <TryOnLink />}>
          <TryOnGrid tryOns={tryOns} />
        </TitledSection>
      )}
    </div>
  );
}

const TryOnLink = () => (
  <Button asChild variant="outline">
    <a href="#tryon">
      <Icon name="person" size={18} />
      Try on
    </a>
  </Button>
);

function TryOnGrid({ tryOns }: { tryOns: TryOn[] }) {
  if (!tryOns.length) {
    return <EmptyState title="Nothing yet" drawing="mirror" />;
  }
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
      {tryOns.map(tryOn => (
        <li key={tryOn.id} className="min-w-0">
          <a href={`#tryon-/${encodeURIComponent(tryOn.id)}`} className="block no-underline">
            <TriedOn tried={tryOn} className="aspect-[2/3]" />
          </a>
        </li>
      ))}
    </ul>
  );
}

// The way to the pages under You: a column beside the page, or a page of its own on a phone.

function SectionNav({ current }: { current: SectionName }) {
  return (
    <nav aria-label="You" className="sticky top-20 grid gap-5 self-start">
      {SECTION_GROUPS.map(({ title, sections }) => (
        <ul key={title} aria-label={title}>
          {sections.map(name => (
            <li key={name}>
              <a
                href={`#you-${name}`}
                aria-current={name === current ? 'page' : undefined}
                className="flex min-h-11 items-center rounded-md px-3 text-[15px] text-muted-foreground no-underline hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground"
              >
                {SECTION_TITLES[name]}
              </a>
            </li>
          ))}
        </ul>
      ))}
    </nav>
  );
}

function SectionList() {
  const { s: state } = useApp();
  return (
    <nav aria-label="You" className="grid gap-5">
      {SECTION_GROUPS.map(({ title, sections }) => (
        <section key={title}>
          <h2 className="sr-only">{title}</h2>
          <ul className="divide-y">
            {sections.map(name => (
              <li key={name}>
                <a
                  href={`#you-${name}`}
                  className="flex min-h-14 press-row items-center gap-2 no-underline"
                >
                  <span className="flex-1">{SECTION_TITLES[name]}</span>
                  <span className="truncate text-[15px] text-muted-foreground">
                    {summariseSection(name, state)}
                  </span>
                  <Icon name="next" size={18} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

function SizeSection() {
  const { s: state } = useApp();
  const save = useSaveSettings();
  return (
    <div className="grid gap-8">
      <TitledSection
        title="Usual sizes"
        action={<DepartmentControl value={state.settings.dept} onChange={dept => save({ dept })} />}
      >
        <UsualSizes />
      </TitledSection>
      <TitledSection title="Your body" action={<UnitSwitch />}>
        <BodyForm />
      </TitledSection>
      <BestFits />
    </div>
  );
}

export function YouScreen({ id }: { id: string }) {
  const isWide = useWide();
  const { section, sheet } = findSection(id);
  // the key: another address starts afresh, also when it is in the same section
  const renderSection = (name: SectionName) => (
    <div key={id} className="min-w-0">
      <SectionBody name={name} sheet={sheet} />
    </div>
  );
  if (isWide) {
    const shown = section ?? 'size';
    return (
      <Page>
        <div className="grid grid-cols-[200px_minmax(0,1000px)] gap-11">
          <SectionNav current={shown} />
          <div className="grid min-w-0 content-start gap-4">
            <h1 className="flex min-h-11 items-center text-lg font-medium">
              {SECTION_TITLES[shown]}
            </h1>
            {renderSection(shown)}
          </div>
        </div>
      </Page>
    );
  }
  return (
    <Page>
      <SectionTopBar section={section} />
      {section ? renderSection(section) : <SectionList />}
    </Page>
  );
}

const SectionTopBar = ({ section }: { section?: SectionName }) => (
  <TopBar isAlone>
    <Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0" title="Back">
      <a href={section ? '#you' : '#today'} aria-label="Back">
        <Icon name="back" />
      </a>
    </Button>
    <h1 className="truncate text-base font-medium">{section ? SECTION_TITLES[section] : 'You'}</h1>
  </TopBar>
);

function SectionBody({ name, sheet }: { name: SectionName; sheet?: SettingsSheetName }) {
  switch (name) {
    case 'size':
      return <SizeSection />;
    case 'style':
      return <FitStyleScreen />;
    case 'photos':
      return <PhotosSection />;
    default:
      return <SettingsSection name={name} sheet={sheet} />;
  }
}
