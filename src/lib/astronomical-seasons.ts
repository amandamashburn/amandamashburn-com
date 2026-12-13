// Astronomical season instants (Northern Hemisphere) via Jean Meeus,
// Astronomical Algorithms, Ch. 27 — polynomial JDE₀ + periodic terms.

const EQUINOX_P_TERMS = [
  485, 324.96, 1934.136,
  203, 337.23, 32964.467,
  199, 342.08, 20.186,
  182, 27.85, 445267.112,
  156, 73.14, 45036.886,
  136, 171.52, 22518.443,
  77, 222.54, 65928.934,
  74, 296.72, 3034.906,
  70, 243.58, 9037.513,
  58, 119.81, 33718.147,
  52, 297.17, 150.678,
  50, 21.02, 2281.226,
  45, 247.54, 29929.562,
  44, 325.15, 31555.956,
  29, 60.93, 4443.417,
  18, 155.12, 67555.328,
  17, 288.79, 4562.452,
  16, 198.04, 62894.029,
  14, 199.76, 31436.921,
  12, 95.39, 14577.848,
  12, 287.11, 31931.756,
  12, 320.81, 34777.259,
  9, 227.73, 1222.114,
  8, 15.45, 16859.074,
] as const;

const JDE0_TAB_1000: readonly (readonly number[])[] = [
  [1721139.29189, 365242.1374, 0.06134, 0.00111, -0.00071],
  [1721233.25401, 365241.72562, -0.05323, 0.00907, 0.00025],
  [1721325.70455, 365242.49558, -0.11677, -0.00297, 0.00074],
  [1721414.39987, 365242.88257, -0.00769, -0.00933, -0.00006],
];

const JDE0_TAB_2000: readonly (readonly number[])[] = [
  [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057],
  [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.0003],
  [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078],
  [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032],
];

export type AstronomicalSeasonKind =
  | "spring-equinox"
  | "summer-solstice"
  | "autumn-equinox"
  | "winter-solstice";

export interface AstronomicalSeasonEvent {
  kind: AstronomicalSeasonKind;
  label: string;
  /** Instant in UTC (from TT via ΔT). */
  instantUtc: Date;
}

const KIND_ORDER: AstronomicalSeasonKind[] = [
  "spring-equinox",
  "summer-solstice",
  "autumn-equinox",
  "winter-solstice",
];

const LABELS: Record<AstronomicalSeasonKind, string> = {
  "spring-equinox": "Spring Equinox",
  "summer-solstice": "Summer Solstice",
  "autumn-equinox": "Autumn Equinox",
  "winter-solstice": "Winter Solstice",
};

function dcos(degrees: number): number {
  return Math.cos((degrees * Math.PI) / 180);
}

/** ΔT in seconds (Meeus Ch. 10; TT → UT). */
function deltaTSeconds(year: number): number {
  const t = (year - 2000) / 100;
  let dT = 102 + 102 * t + 25.3 * t * t;
  if (year >= 2000 && year < 2100) {
    dT += 0.37 * (year - 2100);
  }
  return dT;
}

/** Julian Ephemeris Day (TT) for equinox/solstice of a Gregorian year. */
export function equinoxSolsticeJde(
  year: number,
  which: 0 | 1 | 2 | 3
): number {
  const JDE0tab = year < 1000 ? JDE0_TAB_1000 : JDE0_TAB_2000;
  const Y = year < 1000 ? year / 1000 : (year - 2000) / 1000;
  const c = JDE0tab[which];

  const JDE0 =
    c[0] +
    c[1] * Y +
    c[2] * Y * Y +
    c[3] * Y * Y * Y +
    c[4] * Y * Y * Y * Y;

  const T = (JDE0 - 2451545.0) / 36525;
  const W = 35999.373 * T - 2.47;
  const deltaL = 1 + 0.0334 * dcos(W) + 0.0007 * dcos(2 * W);

  let S = 0;
  for (let i = 0; i < 24; i++) {
    const j = i * 3;
    S +=
      EQUINOX_P_TERMS[j] *
      dcos(EQUINOX_P_TERMS[j + 1] + EQUINOX_P_TERMS[j + 2] * T);
  }

  return JDE0 + (S * 0.00001) / deltaL;
}

/** Convert Julian Day (UT) to UTC `Date`. */
export function julianDayToUtcDate(jdUt: number): Date {
  return new Date((jdUt - 2440587.5) * 86_400_000);
}

/** TT JDE → UTC `Date`. */
export function equinoxSolsticeUtc(
  year: number,
  which: 0 | 1 | 2 | 3
): Date {
  const jde = equinoxSolsticeJde(year, which);
  const jdUt = jde - deltaTSeconds(year) / 86_400;
  return julianDayToUtcDate(jdUt);
}

export function astronomicalSeasonForYear(
  year: number,
  which: 0 | 1 | 2 | 3
): AstronomicalSeasonEvent {
  return {
    kind: KIND_ORDER[which],
    label: LABELS[KIND_ORDER[which]],
    instantUtc: equinoxSolsticeUtc(year, which),
  };
}

/** Next `count` astronomical seasons strictly after `now` (compare true instant). */
export function getUpcomingAstronomicalSeasons(
  now: Date,
  count = 4
): AstronomicalSeasonEvent[] {
  const nowMs = now.getTime();
  const startYear = now.getFullYear() - 1;
  const endYear = now.getFullYear() + 6;
  const events: AstronomicalSeasonEvent[] = [];

  for (let year = startYear; year <= endYear; year++) {
    for (let which = 0 as 0 | 1 | 2 | 3; which < 4; which++) {
      events.push(astronomicalSeasonForYear(year, which));
    }
  }

  return events
    .filter((e) => e.instantUtc.getTime() > nowMs)
    .sort((a, b) => a.instantUtc.getTime() - b.instantUtc.getTime())
    .slice(0, count);
}

/** Format instant for display (UTC). */
export function formatAstronomicalInstantUtc(d: Date): string {
  const date = d.toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${date} · ${time} UTC`;
}