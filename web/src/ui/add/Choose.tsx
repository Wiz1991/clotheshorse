// A shim: this moved to components/FileButton.tsx, with words for names. New code imports it from there.
import {
  FileButton,
  type FileButtonProps,
  type FileInputProps,
  FileInput as NewFileInput,
} from '../../components/FileButton.tsx';

export { useIsPhone as usePhone } from '../../lib/use-is-phone.ts';

interface OldNames {
  on: FileInputProps['onFiles'];
  camera?: boolean;
  many?: boolean;
}
type Rest<Props> = Omit<Props, 'onFiles' | 'isCamera' | 'isMultiple'>;

export const FileInput = ({ on, camera, many, ...rest }: OldNames & Rest<FileInputProps>) => (
  <NewFileInput onFiles={on} isCamera={camera} isMultiple={many} {...rest} />
);
export const Choose = ({ on, camera, many, ...rest }: OldNames & Rest<FileButtonProps>) => (
  <FileButton onFiles={on} isCamera={camera} isMultiple={many} {...rest} />
);
