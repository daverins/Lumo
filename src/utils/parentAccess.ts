export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'Lifetime';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'Verified';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
