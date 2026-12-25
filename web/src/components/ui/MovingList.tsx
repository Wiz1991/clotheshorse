import type { ComponentProps } from 'react';
import { useMoves } from '../../lib/motion/use-moves.ts';

/** A list whose rows make room for a new one and close up when one goes. Give the rows keys. */
export function MovingList(props: ComponentProps<'ul'>) {
  const list = useMoves<HTMLUListElement>();
  return <ul {...props} ref={list} />;
}
