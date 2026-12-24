import { LoaderCircle } from 'lucide-react';

export const Spinner = ({ label }: { label?: string }) => (
  <span className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
    <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
    {label}
  </span>
);
