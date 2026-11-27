import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { cmsApiUrl } from "./cms";
import { languageCookie, parseLanguage, type Language } from "./language";

// Admin switch: Site Settings → Language → "Show Bangla language".
// Only an explicit `false` turns Bangla off; a missing value or a failed fetch keeps Bangla available.
export const isBanglaEnabled = cache(async (): Promise<boolean> => {
  const url = cmsApiUrl(`*[_id == "siteSettings"][0].banglaEnabled`);
  if (!url) return true;
  try {
    const response = await fetch(url, { next: { revalidate: 60, tags: ["website-content"] }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return true;
    return (await response.json()).result !== false;
  } catch {
    return true;
  }
});

// The visitor's language. When Bangla is switched off the site is English for everyone,
// which also means the first-visit language chooser is not shown.
export const getLanguage = cache(async (): Promise<Language | undefined> => {
  const preference = parseLanguage((await cookies()).get(languageCookie)?.value);
  if (!(await isBanglaEnabled())) return "en";
  return preference;
});
