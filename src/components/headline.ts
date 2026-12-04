/**
 * Display size by length, so a two-word name and a 200-character tagline both fit
 * the first screen: short heads at full display size, long ones a step or two down.
 */
export function headlineClass(text: string): string {
  const length = [...text].length;
  if (length <= 40) return 'headline--short';
  if (length <= 90) return 'headline--medium';
  return 'headline--long';
}
