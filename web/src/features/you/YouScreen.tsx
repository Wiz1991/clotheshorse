// #you. Everything about the person: sizes, style, photos of them with what they tried on, and the settings. A laptop has the list beside the page; on a phone #you is the list and each line opens a page.
import { Page } from '../../components/Page.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useWide } from '../../lib/wide.ts';
import { FitStyleScreen } from '../fit-style/FitStyleScreen.tsx';
import { PhotosSection } from './PhotosSection.tsx';
import { SectionList, SectionNav } from './SectionLinks.tsx';
import { SizeSection } from './SizeSection.tsx';
import { SettingsSection } from './settings/SettingsSection.tsx';
import type { SettingsSheetName } from './settings/setting-types.ts';
import { findSection, SECTION_TITLES, type SectionName } from './you-sections.ts';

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
