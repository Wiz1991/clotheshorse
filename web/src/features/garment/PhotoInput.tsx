export interface PhotoInputProps {
  label: string;
  onPick: (files: File[]) => void;
  isMultiple?: boolean;
}

/** Lies unseen over the button it stands in, so a tap on the button opens the camera or the files. */
export const PhotoInput = ({ label, onPick, isMultiple }: PhotoInputProps) => (
  <input
    className="absolute inset-0 size-full cursor-pointer opacity-0"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    aria-label={label}
    multiple={isMultiple}
    onChange={event => {
      const files = [...(event.target.files ?? [])];
      // so that the same file can be picked again
      event.target.value = '';
      if (files.length) {
        onPick(files);
      }
    }}
  />
);
