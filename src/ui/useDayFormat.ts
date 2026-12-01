import { useI18n } from 'vue-i18n';

/** A day (YYYY-MM-DD) in the user's language. In UTC, so it never shifts by a day. */
export function formatDay(
  locale: string,
  date: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/** The ways the screens write a day, in the current language. */
export function useDayFormat() {
  const { locale } = useI18n();
  const format = (date: string, options: Intl.DateTimeFormatOptions) =>
    formatDay(locale.value, date, options);
  return {
    format,
    /** "5 nov." */
    dayMonth: (date: string) => format(date, { day: 'numeric', month: 'short' }),
    /** "5 nov. 2026" */
    dayMonthYear: (date: string) =>
      format(date, { day: 'numeric', month: 'short', year: 'numeric' }),
  };
}
