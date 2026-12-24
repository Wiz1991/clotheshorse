// What the sky looks like, as a word and an icon. Codes are those of the World Meteorological Organization, as Open-Meteo sends them.
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudHail,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  type LucideIcon,
  Moon,
  Sun,
} from 'lucide-react';
import type { Sky } from '../../../../shared/types.ts';

interface SkyKind {
  codes: RegExp;
  word: string;
  icon: LucideIcon;
  nightIcon?: LucideIcon;
}

const CLOUDY: SkyKind = { codes: /^3$/, word: 'Cloudy', icon: Cloud };
const KINDS: SkyKind[] = [
  { codes: /^0$/, word: 'Clear', icon: Sun, nightIcon: Moon },
  { codes: /^[12]$/, word: 'Partly cloudy', icon: CloudSun, nightIcon: CloudMoon },
  CLOUDY,
  { codes: /^4[58]$/, word: 'Fog', icon: CloudFog },
  { codes: /^5\d$/, word: 'Drizzle', icon: CloudDrizzle },
  { codes: /^(6[67])$/, word: 'Freezing rain', icon: CloudHail },
  { codes: /^(6[1-5]|8[0-2])$/, word: 'Rain', icon: CloudRain },
  { codes: /^(7\d|8[56])$/, word: 'Snow', icon: CloudSnow },
  { codes: /^9\d$/, word: 'Thunderstorm', icon: CloudLightning },
];
const RAIN_CODE = 61;
const CLOUDY_CODE = 3;

export type SkyLike = Sky & { rain?: boolean | number };

/** Forecasts from before the codes were kept only know rain. */
export function findSkyKind(sky: SkyLike): SkyKind {
  const code = String(sky.code ?? (sky.rain ? RAIN_CODE : CLOUDY_CODE));
  return KINDS.find(kind => kind.codes.test(code)) ?? CLOUDY;
}

export const describeSky = (sky: SkyLike) => findSkyKind(sky).word;

export const isSnow = (sky: Sky) => /^(7\d|8[56])$/.test(String(sky.code));
