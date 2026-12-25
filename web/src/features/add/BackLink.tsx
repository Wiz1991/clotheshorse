import { IconButton } from '../../components/ui/IconButton.tsx';

export const BackLink = ({ href, name }: { href: string; name: string }) => (
  <IconButton icon="back" label={name} href={href} className="-ml-3 shrink-0" />
);
