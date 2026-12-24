export interface PhotoInputProps {
  label: string;
  onPick: (file: File | null) => void;
}

/** Lies unseen over the button it stands in, so a tap on the button opens the camera or the files. */
export const PhotoInput = ({ label, onPick }: PhotoInputProps) => (
  <input
    className="absolute inset-0 size-full cursor-pointer opacity-0"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    aria-label={label}
    onChange={event => {
      onPick(event.target.files?.[0] ?? null);
      // so that the same file can be picked again
      event.target.value = '';
    }}
  />
);
