import { GB, DE, HU, NL } from "country-flag-icons/react/3x2";

export const LANGUAGES = [
  { code: "en", name: "English", flag: GB },
  { code: "de", name: "Deutsch", flag: DE },
  { code: "hu", name: "Magyar", flag: HU },
  { code: "nl", name: "Nederlands", flag: NL },
] as const;
