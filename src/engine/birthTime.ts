import { Temporal } from '@js-temporal/polyfill';
import type { BirthInput } from './types';

export const DEFAULT_ZONE = '+08:00';

export function birthInstant(input: BirthInput) {
  return Temporal.ZonedDateTime.from({
    year: input.year, month: input.month, day: input.day, hour: input.hour, minute: input.minute,
    timeZone: input.timeZone || DEFAULT_ZONE,
  }, { overflow: 'reject', disambiguation: 'reject' });
}

export function birthDayRange(input: BirthInput) {
  const day = Temporal.PlainDate.from({year: input.year, month: input.month, day: input.day}, {overflow:'reject'});
  const zone = input.timeZone || DEFAULT_ZONE;
  const start = day.toZonedDateTime(zone);
  if (!start.toPlainDate().equals(day)) throw new RangeError('该时区不存在这个日期');
  return [new Date(start.epochMilliseconds), new Date(day.add({days:1}).toZonedDateTime(zone).epochMilliseconds - 1)] as const;
}

export function beijingBirth(input: BirthInput): BirthInput {
  const bjt = birthInstant(input).withTimeZone(DEFAULT_ZONE);
  return {...input, year:bjt.year, month:bjt.month, day:bjt.day, hour:bjt.hour, minute:bjt.minute};
}
