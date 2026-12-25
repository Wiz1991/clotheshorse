import { type ComponentType, createElement, lazy, type ReactNode, useState } from 'react';

export type LoadedLater<Props extends object> = ((props: Props) => ReactNode) & {
  /** Resolves when it can be drawn at once. */
  load: () => Promise<unknown>;
  isLoaded: () => boolean;
};

/** A component from a file of its own, which is loaded when it is first drawn or with `load()`. Needs a `<Suspense>` around it. */
export function loadLater<Name extends string, Props extends object = object>(
  loadFile: () => Promise<Record<Name, ComponentType<Props>>>,
  name: Name,
): LoadedLater<Props> {
  let loaded: ComponentType<Props> | undefined;
  const load = async () => {
    const file: Record<Name, ComponentType<Props>> | undefined = await loadFile();
    if (!file) {
      // files gone: pwa.tsx reloads the page
      return new Promise<never>(() => {});
    }
    loaded = file[name];
    return { default: loaded };
  };
  const Waiting = lazy(load);
  /** `lazy` always waits for a moment, also for what is there. A page that slides in cannot be empty first, and a phone opens its keyboard only for a field that is there right after the tap. */
  const Later = (props: Props) => {
    const [Drawn] = useState<ComponentType<Props>>(() => loaded ?? Waiting);
    return createElement(Drawn, props);
  };
  return Object.assign(Later, { load, isLoaded: () => !!loaded });
}
