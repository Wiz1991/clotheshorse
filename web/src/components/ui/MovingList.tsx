import { type ComponentProps, useRef } from 'react';
import { BeforeChange } from '../../lib/motion/BeforeChange.tsx';
import { describeList } from '../../lib/motion/list-change.ts';

/** A list whose rows make room for a new one and close up when one goes. Give the rows keys. */
export function MovingList(props: ComponentProps<'ul'>) {
  const list = useRef<HTMLUListElement>(null);
  return (
    <>
      <BeforeChange box={list} describe={describeList} />
      <ul {...props} ref={list} />
    </>
  );
}

/** The same for a grid that is no list. */
export function MovingGrid(props: ComponentProps<'div'>) {
  const grid = useRef<HTMLDivElement>(null);
  return (
    <>
      <BeforeChange box={grid} describe={describeList} />
      <div {...props} ref={grid} />
    </>
  );
}
