// program_days.days_of_week carries RnD explore_routines.json routine "days"
// verbatim (e.g. "2,4,6"), 1=Sunday..7=Saturday (see sql/schema.sql).
const WEEKDAY_KEYS = [
  'common.weekdaySun',
  'common.weekdayMon',
  'common.weekdayTue',
  'common.weekdayWed',
  'common.weekdayThu',
  'common.weekdayFri',
  'common.weekdaySat',
] as const;

/** Translation keys for each day in `daysOfWeek`, in schedule order (not reordered for locale). */
export function weekdayLabelKeys(daysOfWeek: string): string[] {
  return daysOfWeek
    .split(',')
    .map((d) => Number(d.trim()))
    .filter((d) => d >= 1 && d <= 7)
    .map((d) => WEEKDAY_KEYS[d - 1]);
}
