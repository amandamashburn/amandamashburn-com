// Meteorological seasons (Northern Hemisphere): fixed calendar starts at local midnight.

export type MeteorologicalSeasonKind = "winter" | "spring" | "summer" | "autumn";

export interface MeteorologicalSeasonEvent {
  kind: MeteorologicalSeasonKind;
  label: string;
  /** Local midnight at season start. */
  startLocal: Date;
}

const SEASONS: { kind: MeteorologicalSeasonKind; label: string; month: number; day: number }[] =
  [
    { kind: "spring", label: "Spring", month: 2, day: 1 }, // Mar 1
    { kind: "summer", label: "Summer", month: 5, day: 1 }, // Jun 1
    { kind: "autumn", label: "Autumn", month: 8, day: 1 }, // Sep 1
    { kind: "winter", label: "Winter", month: 11, day: 1 }, // Dec 1
  ];

function seasonStartLocal(year: number, index: number): Date {
  const s = SEASONS[index];
  return new Date(year, s.month, s.day);
}

export function meteorologicalSeasonForStart(
  startLocal: Date,
  index: number
): MeteorologicalSeasonEvent {
  const s = SEASONS[index];
  return {
    kind: s.kind,
    label: s.label,
    startLocal,
  };
}

/** Next `count` meteorological seasons strictly after `now` (local midnight starts). */
export function getUpcomingMeteorologicalSeasons(
  now: Date,
  count = 4
): MeteorologicalSeasonEvent[] {
  const nowMs = now.getTime();
  const events: MeteorologicalSeasonEvent[] = [];
  const startYear = now.getFullYear() - 1;
  const endYear = now.getFullYear() + 3;

  for (let year = startYear; year <= endYear; year++) {
    for (let i = 0; i < SEASONS.length; i++) {
      const start = seasonStartLocal(year, i);
      events.push(meteorologicalSeasonForStart(start, i));
    }
  }

  return events
    .filter((e) => e.startLocal.getTime() > nowMs)
    .sort((a, b) => a.startLocal.getTime() - b.startLocal.getTime())
    .slice(0, count);
}

export function formatMeteorologicalStart(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}