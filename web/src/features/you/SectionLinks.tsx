// The way to the pages under You: a column beside the page, or a page of its own on a phone.
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import {
  SECTION_GROUPS,
  SECTION_TITLES,
  type SectionName,
  summariseSection,
} from './you-sections.ts';

export function SectionNav({ current }: { current: SectionName }) {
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

export function SectionList() {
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
