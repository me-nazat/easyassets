export type DashboardPeriod =
  | "this_month"
  | "week"
  | "biweek"
  | "last_30"
  | "quarter"
  | "year"
  | "custom";

export function toIsoDate(input: Date | string = new Date()): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

export function toMonthKey(input: Date | string = new Date()): string {
  return toIsoDate(input).slice(0, 7);
}

export function getMonthBounds(monthKey: string): {
  start: string;
  end: string;
  daysInMonth: number;
  year: number;
  month: number;
} {
  const [yStr, mStr] = monthKey.split("-");
  const now = new Date();
  const year = Number(yStr) || now.getUTCFullYear();
  const month = Number(mStr) || now.getUTCMonth() + 1;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${String(daysInMonth).padStart(2, "0")}`,
    daysInMonth,
    year,
    month,
  };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, month } = getMonthBounds(monthKey);
  const d = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function addDaysIso(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function diffDaysInclusive(startIso: string, endIso: string): number {
  const s = new Date(`${startIso.slice(0, 10)}T00:00:00Z`).getTime();
  const e = new Date(`${endIso.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((e - s) / 86_400_000) + 1);
}

/**
 * Returns 0 for Monday .. 6 for Sunday (ISO weekday alignment for MON-SUN calendar grids).
 */
export function getMondayWeekdayIndex(isoDate: string): number {
  const day = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`).getUTCDay();
  return (day + 6) % 7;
}

export function resolvePeriodRanges(options: {
  period?: string;
  monthOverride?: string;
  customStart?: string;
  customEnd?: string;
  referenceDate?: Date;
}): {
  period: DashboardPeriod;
  label: string;
  start: string;
  end: string;
  prevStart: string;
  prevEnd: string;
  targetMonth: string;
} {
  const ref = options.referenceDate ?? new Date();
  const todayIso = toIsoDate(ref);
  const currentMonth = toMonthKey(ref);
  const targetMonth =
    options.monthOverride && /^\d{4}-\d{2}$/.test(options.monthOverride)
      ? options.monthOverride
      : currentMonth;

  const rawPeriod = (options.period || "this_month") as DashboardPeriod;

  if (
    rawPeriod === "custom" &&
    options.customStart &&
    options.customEnd &&
    /^\d{4}-\d{2}-\d{2}$/.test(options.customStart) &&
    /^\d{4}-\d{2}-\d{2}$/.test(options.customEnd)
  ) {
    const start = options.customStart <= options.customEnd ? options.customStart : options.customEnd;
    const end = options.customStart <= options.customEnd ? options.customEnd : options.customStart;
    const span = diffDaysInclusive(start, end);
    const prevEnd = addDaysIso(start, -1);
    const prevStart = addDaysIso(prevEnd, -(span - 1));
    return {
      period: "custom",
      label: `${start} to ${end}`,
      start,
      end,
      prevStart,
      prevEnd,
      targetMonth: end.slice(0, 7),
    };
  }

  if (rawPeriod === "week") {
    const weekday = getMondayWeekdayIndex(todayIso);
    const start = addDaysIso(todayIso, -weekday);
    const end = addDaysIso(start, 6);
    return {
      period: "week",
      label: "This Week",
      start,
      end,
      prevStart: addDaysIso(start, -7),
      prevEnd: addDaysIso(start, -1),
      targetMonth: todayIso.slice(0, 7),
    };
  }

  if (rawPeriod === "biweek") {
    const end = todayIso;
    const start = addDaysIso(end, -13);
    const prevEnd = addDaysIso(start, -1);
    const prevStart = addDaysIso(prevEnd, -13);
    return {
      period: "biweek",
      label: "Last 14 Days",
      start,
      end,
      prevStart,
      prevEnd,
      targetMonth: todayIso.slice(0, 7),
    };
  }

  if (rawPeriod === "last_30") {
    const end = todayIso;
    const start = addDaysIso(end, -29);
    const prevEnd = addDaysIso(start, -1);
    const prevStart = addDaysIso(prevEnd, -29);
    return {
      period: "last_30",
      label: "Last 30 Days",
      start,
      end,
      prevStart,
      prevEnd,
      targetMonth: todayIso.slice(0, 7),
    };
  }

  if (rawPeriod === "quarter") {
    const { year, month } = getMonthBounds(targetMonth);
    const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
    const start = `${year}-${String(qStartMonth).padStart(2, "0")}-01`;
    const endBounds = getMonthBounds(`${year}-${String(qStartMonth + 2).padStart(2, "0")}`);
    const prevStartDate = new Date(Date.UTC(year, qStartMonth - 4, 1));
    const prevYear = prevStartDate.getUTCFullYear();
    const prevStartMonth = prevStartDate.getUTCMonth() + 1;
    const prevStart = `${prevYear}-${String(prevStartMonth).padStart(2, "0")}-01`;
    const prevEndMonthKey = `${prevYear}-${String(prevStartMonth + 2).padStart(2, "0")}`;
    const prevEnd = getMonthBounds(prevEndMonthKey).end;
    return {
      period: "quarter",
      label: `Q${Math.floor((month - 1) / 3) + 1} ${year}`,
      start,
      end: endBounds.end,
      prevStart,
      prevEnd,
      targetMonth,
    };
  }

  if (rawPeriod === "year") {
    const { year } = getMonthBounds(targetMonth);
    return {
      period: "year",
      label: String(year),
      start: `${year}-01-01`,
      end: `${year}-12-31`,
      prevStart: `${year - 1}-01-01`,
      prevEnd: `${year - 1}-12-31`,
      targetMonth,
    };
  }

  const bounds = getMonthBounds(targetMonth);
  const prevMonthKey = shiftMonthKey(targetMonth, -1);
  const prevBounds = getMonthBounds(prevMonthKey);
  return {
    period: "this_month",
    label: targetMonth,
    start: bounds.start,
    end: bounds.end,
    prevStart: prevBounds.start,
    prevEnd: prevBounds.end,
    targetMonth,
  };
}

export function getMonthDropdownOptions(
  anchorMonthKey: string = toMonthKey(),
  monthsBack = 14,
  monthsForward = 6
): Array<{ value: string; label: string; monthUpper: string; year: string }> {
  const result: Array<{ value: string; label: string; monthUpper: string; year: string }> = [];
  for (let offset = monthsForward; offset >= -monthsBack; offset--) {
    const key = shiftMonthKey(anchorMonthKey, offset);
    const d = new Date(`${key}-01T00:00:00Z`);
    const monthName = d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
    const year = String(d.getUTCFullYear());
    result.push({
      value: key,
      label: `${monthName} ${year}`,
      monthUpper: monthName.toUpperCase(),
      year,
    });
  }
  return result;
}

export function formatDisplayDate(isoDate: string, locale = "en"): string {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
