import { en, type Messages } from "./en";
import { es } from "./es";
import { ja } from "./ja";
import type { Language } from "./language";
import { zhCN } from "./zh-cn";
import { zhTW } from "./zh-tw";

export const CATALOGS: Record<Language, Messages> = {
  en,
  ja,
  es,
  "zh-CN": zhCN,
  "zh-TW": zhTW
};
