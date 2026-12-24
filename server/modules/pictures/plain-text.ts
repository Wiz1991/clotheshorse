/** Words from people, shops and labels, made harmless before they go into an instruction. */
export const plainText = (text = '', longest = 60) =>
  text
    .replace(/[^\p{L}\p{N} .,%'&/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, longest);
