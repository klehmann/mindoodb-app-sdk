import type { MindooDBAppHostProfile, MindooDBAppLaunchContext } from "./types";

/**
 * The id of the Haven build the app runs in: `""` for the standard Haven, else
 * the customer profile's id (e.g. `"acme"`). Hosts that predate
 * `launchContext.hostProfile` are the standard Haven.
 *
 * ```ts
 * if (hostProfileId(session.launchContext) === "acme") showAcmeQuoteTemplates();
 * ```
 */
export function hostProfileId(context: Pick<MindooDBAppLaunchContext, "hostProfile">): string {
  return context.hostProfile?.id ?? "";
}

/**
 * Applies the host profile's brand colours as CSS custom properties
 * (`--haven-profile-primary`, `--haven-profile-primary-contrast`) on `target`,
 * so an app can restyle itself with CSS alone. Removes them for a profile
 * without colours. Returns whether colours were set.
 */
export function applyHostProfileColors(
  profile: MindooDBAppHostProfile | undefined,
  target: HTMLElement = document.documentElement,
): boolean {
  const colors = profile?.colors;
  if (!colors) {
    target.style.removeProperty("--haven-profile-primary");
    target.style.removeProperty("--haven-profile-primary-contrast");
    return false;
  }
  target.style.setProperty("--haven-profile-primary", colors.primary);
  target.style.setProperty("--haven-profile-primary-contrast", colors.primaryContrast);
  return true;
}
