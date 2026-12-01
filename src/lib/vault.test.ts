import { describe, expect, it } from "vitest";
import { createVault, decryptFile, encryptFile, unlockVault } from "./vault";

describe("file vault", () => {
  it("unlocks only with the right passphrase", async () => {
    const vault = await createVault("correct horse battery", 1000);
    expect(vault.salt).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(await unlockVault("correct horse battery", vault.salt, vault.check, 1000)).not.toBeNull();
    expect(await unlockVault("wrong horse battery", vault.salt, vault.check, 1000)).toBeNull();
  });

  it("round-trips a file and never stores it in plain text", async () => {
    const { key } = await createVault("correct horse battery", 1000);
    const sealed = await encryptFile(key, new Blob(["secret plans"], { type: "text/plain" }));
    expect(sealed.iv).toMatch(/^[A-Za-z0-9+/]{16}$/);
    expect(await sealed.blob.text()).not.toContain("secret plans");
    expect(await (await decryptFile(key, sealed.iv, sealed.blob, "text/plain")).text()).toBe("secret plans");
  });
});
