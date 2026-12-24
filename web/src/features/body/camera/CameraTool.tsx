import type { ReactNode } from 'react';
import { Icon, type IconName } from '../../../components/ui/Icon.tsx';

export interface CameraToolProps {
  name: string;
  /** Without an icon the children are shown. */
  icon?: IconName;
  onClick: () => void;
  isDisabled?: boolean;
  children?: ReactNode;
}

/** A round button on the black camera screen. Away while it cannot be used. */
export const CameraTool = ({ name, icon, onClick, isDisabled, children }: CameraToolProps) => (
  <button
    type="button"
    aria-label={name}
    title={name}
    onClick={onClick}
    className="grid h-12 min-w-12 place-items-center rounded-full px-2 text-[15px] tabular-nums outline-offset-2 outline-white disabled:invisible"
    disabled={isDisabled}
  >
    {icon ? <Icon name={icon} size={24} /> : children}
  </button>
);
