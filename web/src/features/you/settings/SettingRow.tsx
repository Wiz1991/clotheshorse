import type { ReactNode } from 'react';

export interface SettingRowProps {
  icon?: ReactNode;
  title: ReactNode;
  /** One muted line under the title. */
  note?: ReactNode;
  /** The control at the other end. */
  children?: ReactNode;
}

export const SettingRow = ({ icon, title, note, children }: SettingRowProps) => (
  <div className="flex min-h-15 items-center gap-4 py-2">
    {icon && <span className="grid w-6 shrink-0 place-items-center">{icon}</span>}
    <div className="min-w-0 flex-1">
      <h3 className="text-sm font-normal">{title}</h3>
      {note && <p className="text-[13px] text-muted-foreground [overflow-wrap:anywhere]">{note}</p>}
    </div>
    {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
  </div>
);

export const SettingRows = ({ children }: { children: ReactNode }) => (
  <div className="divide-y border-y empty:hidden">{children}</div>
);
