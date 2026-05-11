// Design system tokens — brutalist, high-contrast, utility-driven
export const colors = {
  bg: '#F1F5F9',         // slate-50/100
  surface: '#FFFFFF',
  text: '#0F172A',       // slate-900
  textMuted: '#64748B',  // slate-500
  border: '#CBD5E1',     // slate-300
  borderStrong: '#0F172A',
  primary: '#1E3A8A',    // blue-800
  primaryDark: '#172554',
  danger: '#DC2626',     // red-600
  warning: '#F59E0B',    // amber-500
  success: '#059669',    // emerald-600
  divider: '#E2E8F0',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  none: 0,
  sm: 2,
  md: 4,
};

export const fontSizes = {
  label: 12,
  body: 16,
  data: 18,
  h3: 20,
  h2: 24,
  h1: 32,
  hero: 40,
};

export const touchTarget = 56;

export const OFFICER_ROSTER = [
  'stržm. Kristián Bencsik',
  'nstržm. Norbert Nagy',
  'kpt. Ing. Tibor Dobó',
  'por. Ing. Csilla Illésová',
] as const;

export const VEHICLE_TYPES = [
  { key: 'osobne', label: 'Osobné auto' },
  { key: 'dodavka', label: 'Dodávka' },
  { key: 'kamion', label: 'Kamión' },
  { key: 'autobus', label: 'Autobus' },
] as const;

export const SCOPE_OPTIONS = [
  { key: 'cv_vonk', label: 'Čiastočná vnútorná a vonkajšia kontrola MDP' },
  { key: 'doklady', label: 'Kontrola dokladov' },
  { key: 'adr', label: 'Kontrola ADR' },
  { key: 'taxi', label: 'Kontrola Taxislužby' },
] as const;

export const RESULTS = [
  { key: 'Negativne', label: 'Negatívne', color: colors.success },
  { key: 'Danove porusenie', label: 'Daňové porušenie', color: colors.danger },
  { key: 'Colne porusenie', label: 'Colné porušenie', color: colors.danger },
  { key: 'Blokova pokuta', label: 'Bloková pokuta', color: colors.warning },
] as const;

export function vehicleTypeLabel(key: string): string {
  return VEHICLE_TYPES.find((v) => v.key === key)?.label ?? key;
}

export function resultLabel(key: string): string {
  return RESULTS.find((r) => r.key === key)?.label ?? key;
}

export function resultColor(key: string): string {
  return RESULTS.find((r) => r.key === key)?.color ?? colors.text;
}
