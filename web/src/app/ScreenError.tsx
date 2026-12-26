// A fault in one screen: the bars stay, so every other screen can still be opened.
import { Component, type ReactNode, useEffect } from 'react';
import { Drawing } from '../components/Drawing.tsx';
import { Button } from '../components/ui/button.tsx';
import { Icon } from '../components/ui/Icon.tsx';

const MINUTE = 60_000;
const reload = () => location.reload();

/** Nobody is there to press the button of a tablet on the wall. */
function Message({ reloadsItself }: { reloadsItself: boolean }) {
  useEffect(() => {
    if (!reloadsItself) {
      return;
    }
    const timer = setTimeout(reload, MINUTE);
    return () => clearTimeout(timer);
  }, [reloadsItself]);
  return (
    <div className="grid min-h-[60vh] place-content-center justify-items-center gap-5 p-6 text-center">
      <Drawing name="broken" />
      <h1 className="text-base font-medium">This page has a fault</h1>
      <Button variant="outline" onClick={reload}>
        <Icon name="refresh" />
        Reload
      </Button>
    </div>
  );
}

interface ScreenErrorProps {
  /** Another one tries again. */
  address: string;
  reloadsItself: boolean;
  children: ReactNode;
}

export class ScreenError extends Component<ScreenErrorProps, { failedAt?: string }> {
  state: { failedAt?: string } = {};
  static getDerivedStateFromError() {
    return { failedAt: '' };
  }
  static getDerivedStateFromProps({ address }: ScreenErrorProps, state: { failedAt?: string }) {
    if (state.failedAt === '') {
      return { failedAt: address };
    }
    return state.failedAt !== undefined && state.failedAt !== address
      ? { failedAt: undefined }
      : null;
  }
  render() {
    const { children, reloadsItself } = this.props;
    return this.state.failedAt === undefined ? children : <Message reloadsItself={reloadsItself} />;
  }
}
