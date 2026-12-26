/** Models are asked for plain text. What still comes as Markdown loses its marks. */
export const removeMarkdown = (text: string) =>
  text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '– ')
    .replace(/`([^`]+)`/g, '$1');
