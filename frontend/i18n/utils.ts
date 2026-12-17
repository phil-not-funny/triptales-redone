import { GB, DE, HU, NL } from "country-flag-icons/react/3x2";
import { de } from "date-fns/locale/de";
import { enUS } from "date-fns/locale/en-US";
import { hu } from "date-fns/locale/hu";
import { nl } from "date-fns/locale/nl";

export const LANGUAGES = [
  { code: "en", name: "English", flag: GB, calendar: enUS },
  { code: "de", name: "Deutsch", flag: DE, calendar: de },
  { code: "hu", name: "Magyar", flag: HU, calendar: hu },
  { code: "nl", name: "Nederlands", flag: NL, calendar: nl },
] as const;
