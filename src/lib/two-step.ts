type Claims = { aal?: unknown; has_mfa?: unknown; passkey_verified?: unknown } | null | undefined;

/** True when the account uses two-step sign-in and this session hasn't proved it yet with a code or a trusted passkey. */
export const needsSecondStep = (claims: Claims) => !!claims && claims.has_mfa === true && claims.aal !== "aal2" && claims.passkey_verified !== true;
