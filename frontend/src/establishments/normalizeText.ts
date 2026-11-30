export function normalizeForSearch(text: string): string {
  if (!text || !text.trim()) {
    return '';
  }

  return text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}
