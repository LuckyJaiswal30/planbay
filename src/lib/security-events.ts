export const SECURITY_EVENTS = {
  signed_in: "Signed in",
  password_changed: "Password changed",
  signed_out_everywhere: "Signed out everywhere",
  two_step_verified: "Passed the two-step check",
  two_step_added: "Turned on two-step sign-in",
  two_step_removed: "Removed an authenticator",
  passkey_added: "Added a passkey",
  passkey_removed: "Removed a passkey",
  passkey_signed_in: "Signed in with a passkey",
  new_device: "Signed in from a new device",
  locked_idle: "Signed out after being idle",
  vault_created: "Set up the file vault",
  vault_removed: "Removed the file vault",
} as const;

/** Events the browser may report after it finishes a step with Supabase directly. Everything else is recorded on the server. */
export const BROWSER_EVENTS = ["two_step_verified", "two_step_added", "two_step_removed", "vault_created", "vault_removed"] as const satisfies (keyof typeof SECURITY_EVENTS)[];

export type SecurityEvent = keyof typeof SECURITY_EVENTS;

/** A short, readable name for a browser from its user agent, like "Safari on macOS". */
export function browserName(userAgent: string | null) {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Firefox\//.test(userAgent)
      ? "Firefox"
      : /Chrome\//.test(userAgent)
        ? "Chrome"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /iPhone|iPad/.test(userAgent)
    ? "iOS"
    : /Android/.test(userAgent)
      ? "Android"
      : /Mac OS X/.test(userAgent)
        ? "macOS"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}
