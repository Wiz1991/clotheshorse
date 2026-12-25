/** The id of the nth new thing in a change. The browser and the server make the same one from the key of the change. */
export const changeId = (prefix: string, key: string, nth: number) =>
  prefix + key + (nth ? `-${nth}` : '');
