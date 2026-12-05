// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { applyHostProfileColors, hostProfileId } from "./hostProfile";

describe("host profile", () => {
  it("reads the profile id, standard Haven on older hosts", () => {
    expect(hostProfileId({ hostProfile: { id: "acme", name: "Acme Haven" } })).toBe("acme");
    expect(hostProfileId({ hostProfile: { id: "" } })).toBe("");
    expect(hostProfileId({})).toBe("");
  });

  it("sets and removes the brand colours as CSS custom properties", () => {
    const el = document.createElement("div");
    expect(
      applyHostProfileColors({ id: "acme", colors: { primary: "#f97316", primaryContrast: "#ffffff" } }, el),
    ).toBe(true);
    expect(el.style.getPropertyValue("--haven-profile-primary")).toBe("#f97316");
    expect(el.style.getPropertyValue("--haven-profile-primary-contrast")).toBe("#ffffff");
    expect(applyHostProfileColors({ id: "" }, el)).toBe(false);
    expect(el.style.getPropertyValue("--haven-profile-primary")).toBe("");
  });
});
