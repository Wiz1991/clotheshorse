/** Text to the clipboard, also where the page is not served over https and the modern way is switched off. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // plain http
    return copyFromField(text);
  }
}

/** The old way: select the text in a field nobody sees, and copy that. */
function copyFromField(text: string): boolean {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  let isCopied = false;
  try {
    isCopied = document.execCommand('copy');
  } catch {
    // the answer says so
  }
  field.remove();
  return isCopied;
}
