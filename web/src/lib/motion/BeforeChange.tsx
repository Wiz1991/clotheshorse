import { Component, type RefObject } from 'react';
import { type Changing, noteBeforeChange } from './page-change.ts';

interface BeforeChangeProps {
  box: RefObject<HTMLElement | null>;
  /** How the box changes. */
  describe: (box: HTMLElement) => Changing;
}

/** Stands beside a box whose content changes. A class, because only that is asked right before React touches the page. */
export class BeforeChange extends Component<BeforeChangeProps> {
  getSnapshotBeforeUpdate() {
    const { box, describe } = this.props;
    if (box.current) {
      noteBeforeChange(box.current, describe(box.current));
    }
    return null;
  }
  // React wants one with the other
  componentDidUpdate() {}
  render() {
    return null;
  }
}
