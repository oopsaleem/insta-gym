// RnD/explore_routines.json workout.color (1-6) -> the exact swatch the source
// app used per routine. Applied as a literal content color on Explore gallery
// cards; contrast is checked against pure black text (see ExplorePage.tsx —
// on #8D5CCE and #D83C5E, black text is the only shade that clears AA 4.5:1).
export const ROUTINE_COLORS: Record<number, string> = {
  1: '#77C217', // green
  2: '#C1B500', // yellow
  3: '#178FC6', // blue
  4: '#8D5CCE', // purple
  5: '#D37100', // orange
  6: '#D83C5E', // pink/red
};

export function routineColorHex(color: number | null | undefined): string | null {
  if (!color) return null;
  return ROUTINE_COLORS[color] ?? null;
}
