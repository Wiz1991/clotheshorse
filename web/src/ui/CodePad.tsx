// A shim: this moved to features/wall/CodePad.tsx. New code imports it from there.
import { type CodePadProps, CodePad as NewCodePad } from '../features/wall/CodePad.tsx';

export const CodePad = ({
  send,
  ...rest
}: Omit<CodePadProps, 'onSubmit'> & { send: CodePadProps['onSubmit'] }) => (
  <NewCodePad onSubmit={send} {...rest} />
);
