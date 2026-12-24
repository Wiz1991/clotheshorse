/** When this calendar month began, or one `add` months away. */
export const month = (add = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + add, 1).getTime();
};
