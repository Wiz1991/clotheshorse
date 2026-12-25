/** When today began. */
export const today = () => new Date().setHours(0, 0, 0, 0);
/** When this calendar month began, or one `add` months away. */
export const month = (add = 0) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + add, 1).getTime();
};
