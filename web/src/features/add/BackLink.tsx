import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';

export const BackLink = ({ href, name }: { href: string; name: string }) => (
  <Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0">
    <a href={href} aria-label={name} title={name}>
      <Icon name="back" />
    </a>
  </Button>
);
