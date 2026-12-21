export interface CountryCode {
  name: string;
  code: string;
  flag: string;
}

export const COUNTRY_CODES: CountryCode[] = [
  { name: 'Indonesia', code: '+62', flag: '🇮🇩' },
  { name: 'Japan', code: '+81', flag: '🇯🇵' },
  { name: 'Vietnam', code: '+84', flag: '🇻🇳' },
  { name: 'China', code: '+86', flag: '🇨🇳' },
];
