/** Browser side of passkeys: turns the server's JSON options into WebAuthn calls and back. */
export const passkeysSupported = () =>
  typeof window !== "undefined" && typeof PublicKeyCredential === "function" && typeof PublicKeyCredential.parseRequestOptionsFromJSON === "function";

export async function autofillAvailable() {
  return passkeysSupported() && typeof PublicKeyCredential.isConditionalMediationAvailable === "function" && (await PublicKeyCredential.isConditionalMediationAvailable());
}

export async function createPasskey(options: unknown) {
  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(options as PublicKeyCredentialCreationOptionsJSON);
  const credential = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null;
  if (!credential) throw new DOMException("No passkey was created.", "NotAllowedError");
  return credential.toJSON();
}

export async function getPasskey(options: unknown, mediation?: CredentialMediationRequirement, signal?: AbortSignal) {
  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(options as PublicKeyCredentialRequestOptionsJSON);
  const credential = (await navigator.credentials.get({ publicKey, mediation, signal })) as PublicKeyCredential | null;
  if (!credential) throw new DOMException("No passkey was chosen.", "NotAllowedError");
  return credential.toJSON();
}

export function passkeyErrorText(error: unknown, adding = false) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "AbortError") return adding ? "Adding the passkey was cancelled." : "Passkey sign-in was cancelled.";
  if (name === "InvalidStateError") return "This device already has a passkey for your account.";
  if (name === "SecurityError") return "Passkeys only work on this site's own address, over HTTPS or localhost.";
  return "The passkey didn't work. Try again, or use your password.";
}
