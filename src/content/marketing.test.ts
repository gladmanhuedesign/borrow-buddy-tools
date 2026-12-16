import { describe, expect, it } from "vitest";
import { allFaqs, homeFaqs, homeRedirect } from "./marketing";

describe("homeRedirect", () => {
  it("sends signed-in visitors of / to the dashboard", () => {
    expect(homeRedirect({ loading: false, isAuthenticated: true })).toBe("/dashboard");
  });

  it("shows the home page to signed-out visitors and while sign-in is still being checked", () => {
    expect(homeRedirect({ loading: false, isAuthenticated: false })).toBeNull();
    expect(homeRedirect({ loading: true, isAuthenticated: false })).toBeNull();
  });
});

describe("marketing copy", () => {
  it("promises nothing the app does not do", () => {
    const text = JSON.stringify([homeFaqs, allFaqs]).toLowerCase();
    for (const banned of ["reminder", "nudge", "leave a group", "iphone", "android", "qr code"]) {
      expect(text).not.toContain(banned);
    }
  });
});
