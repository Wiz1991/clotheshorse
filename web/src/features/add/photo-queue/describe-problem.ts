/** Why a file could not be opened, short enough for one line. */
export const describeUnreadable = (error: unknown) =>
  /HEIC/.test((error as Error).message)
    ? 'HEIC not supported, use JPEG'
    : 'Photo could not be opened';
