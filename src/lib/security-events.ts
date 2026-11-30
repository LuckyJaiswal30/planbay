export const SECURITY_EVENTS = {
  signed_in: "Signed in",
  password_changed: "Password changed",
  signed_out_everywhere: "Signed out everywhere",
} as const;

export type SecurityEvent = keyof typeof SECURITY_EVENTS;
