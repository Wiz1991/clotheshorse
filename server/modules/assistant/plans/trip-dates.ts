// Counting days by the calendar, so that a change of the clocks in between does not matter.

export const plusDays = (time: number, days: number) => {
  const date = new Date(time);
  date.setDate(date.getDate() + days);
  return date.getTime();
};
