"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Chip } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Empty, PageHeader } from "@/components/ui/card";
import { pillSelectClass, SearchField, Switch } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Note, Table, Toolbar } from "@/components/ui/layout";
import { useWorkspace } from "@/features/workspace/store";
import { timeAgo } from "@/lib/dates";
import { formatBytes } from "@/lib/download";
import { KIND_ICON, KIND_NAME, kindOf, opensInBrowser, storedType, type FileKind } from "@/lib/files";
import { counted } from "@/lib/names";
import { createClient } from "@/lib/supabase/browser";
import { decryptFile, encryptFile } from "@/lib/vault";
import type { FileItem } from "@/lib/workspace/types";
import { saveFile } from "@/server/actions/files";
import { LibraryTabs } from "./library-tabs";
import styles from "./library.module.css";
import { useVaultKey } from "./vault-key";

const MAX_BYTES = 50 * 1024 * 1024 - 16;

export function FilesView() {
  const { ws, account, update, notify } = useWorkspace();
  const params = useSearchParams();
  const [supabase] = useState(createClient);
  const vaultKey = useVaultKey();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [kind, setKind] = useState<FileKind | "all">("all");
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<string[]>([]);
  const [encrypt, setEncrypt] = useState(true);
  const picker = useRef<HTMLInputElement>(null);
  const replacing = useRef<FileItem | null>(null);
  const sealing = Boolean(ws.profile.vault_salt) && encrypt;

  /** Uploads straight to the member's private folder, optionally encrypted first, then saves the row. A new version replaces the old upload. */
  const upload = async (files: FileList | null) => {
    const list = [...(files ?? [])];
    if (!list.length) return;
    if (sealing && !vaultKey) return notify("Unlock your vault in Settings, or turn off encryption for this upload.", { tone: "error" });
    const tooBig = list.filter((f) => f.size > MAX_BYTES);
    if (tooBig.length)
      notify(`${tooBig.map((f) => f.name).join(", ")} ${tooBig.length === 1 ? "is over 50 MB and wasn't" : "are over 50 MB and weren't"} uploaded.`, { tone: "error" });
    const previous = replacing.current;
    replacing.current = null;

    for (const file of list.filter((f) => f.size <= MAX_BYTES)) {
      setBusy((b) => [...b, file.name]);
      const path = `${account.id}/${crypto.randomUUID()}`;
      const sealed = sealing && vaultKey ? await encryptFile(vaultKey, file) : null;
      const { error } = await supabase.storage.from("files").upload(path, sealed?.blob ?? file, { contentType: sealed ? "application/octet-stream" : storedType(file.type) });
      if (error) {
        setBusy((b) => b.filter((n) => n !== file.name));
        notify(`${file.name} didn't upload: ${error.message}`, { tone: "error" });
        continue;
      }
      const saved = await saveFile({
        id: previous?.id ?? crypto.randomUUID(),
        name: previous?.name ?? file.name,
        path,
        size: (sealed?.blob ?? file).size,
        mime: file.type,
        project_id: previous?.project_id ?? null,
        version: (previous?.version ?? 0) + 1,
        encrypted: Boolean(sealed),
        iv: sealed?.iv ?? null,
        created_at: previous?.created_at ?? new Date().toISOString(),
      });
      setBusy((b) => b.filter((n) => n !== file.name));
      if (!saved.ok) {
        await supabase.storage.from("files").remove([path]);
        notify(`${file.name} wasn't saved: ${saved.error}`, { tone: "error" });
        continue;
      }
      if (previous) await supabase.storage.from("files").remove([previous.path]);
      update(
        (d) => {
          d.files = [saved.file, ...d.files.filter((f) => f.id !== saved.file.id)];
          return previous ? `${saved.file.name} is now version ${saved.file.version}` : `Uploaded ${file.name}${sealed ? " (encrypted)" : ""}`;
        },
        { local: true, log: { kind: "file", text: previous ? `New version of ${previous.name}` : `Uploaded ${file.name}`, href: "/library/files" } },
      );
    }
  };

  const open = async (file: FileItem, save: boolean) => {
    if (file.encrypted) {
      if (!vaultKey || !file.iv) return notify(`${file.name} is encrypted. Unlock your vault in Settings → Security to open it.`, { tone: "error" });
      const { data, error } = await supabase.storage.from("files").download(file.path);
      if (error) return notify(`Couldn't open ${file.name}: ${error.message}`, { tone: "error" });
      try {
        const url = URL.createObjectURL(await decryptFile(vaultKey, file.iv, data, file.mime));
        const link = Object.assign(document.createElement("a"), { href: url, rel: "noopener" });
        if (save || !opensInBrowser(file.mime)) link.download = file.name;
        else link.target = "_blank";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch {
        notify(`${file.name} couldn't be decrypted with this vault key.`, { tone: "error" });
      }
      return;
    }
    const { data, error } = await supabase.storage.from("files").createSignedUrl(file.path, 300, save ? { download: file.name } : undefined);
    if (error) return notify(`Couldn't open ${file.name}: ${error.message}`, { tone: "error" });
    if (save) window.location.assign(data.signedUrl);
    else window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  /** Hides the file at once and deletes the upload only after the undo window has passed. */
  const remove = (file: FileItem) => {
    let undone = false;
    update((d) => void (d.files = d.files.filter((f) => f.id !== file.id)));
    notify(`Deleted ${file.name}`, {
      undo: () => {
        undone = true;
        update((d) => void d.files.unshift(file));
      },
    });
    setTimeout(() => !undone && supabase.storage.from("files").remove([file.path]), 8000);
  };

  const needle = query.trim().toLowerCase();
  const list = ws.files
    .filter((f) => (kind === "all" || kindOf(f) === kind) && (!needle || f.name.toLowerCase().includes(needle)))
    .sort((a, b) => (b.updated_at ?? b.created_at).localeCompare(a.updated_at ?? a.created_at));
  const total = ws.files.reduce((sum, f) => sum + f.size, 0);
  const byKind = (Object.keys(KIND_NAME) as FileKind[])
    .map((k) => ({ kind: k, size: ws.files.filter((f) => kindOf(f) === k).reduce((sum, f) => sum + f.size, 0) }))
    .filter((x) => x.size > 0);

  return (
    <>
      <PageHeader title="Library" sub={`${counted(ws.files.length, "file")}, ${formatBytes(total)} in your private storage folder.`}>
        <Button variant="primary" icon="upload" onClick={() => picker.current?.click()}>
          Upload
        </Button>
      </PageHeader>
      <LibraryTabs />
      <div
        className={styles.drop}
        data-over={over || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload(e.dataTransfer.files);
        }}
      >
        <span>
          <b>Drop files here</b> or choose them. Up to 50 MB each, stored in your private folder.
        </span>
        {ws.profile.vault_salt && <Switch checked={encrypt} onChange={setEncrypt} label={vaultKey || !encrypt ? "Encrypt before upload" : "Encrypt (unlock the vault first)"} />}
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
        <Button icon="upload" onClick={() => picker.current?.click()}>
          Choose files
        </Button>
      </div>
      {busy.length > 0 && <Note>Uploading {busy.join(", ")}…</Note>}

      <Toolbar>
        <SearchField value={query} onChange={setQuery} label="Find a file" placeholder="Find a file" />
        <Chip pressed={kind === "all"} onClick={() => setKind("all")}>
          All
        </Chip>
        {(Object.keys(KIND_NAME) as FileKind[]).map((k) => (
          <Chip key={k} pressed={kind === k} onClick={() => setKind(k)}>
            {KIND_NAME[k]}
          </Chip>
        ))}
      </Toolbar>

      <div className={styles.files}>
        <div>
          <Card>
            {list.length === 0 ? (
              <Empty icon="upload" title={ws.files.length ? "No files match" : "No files yet"}>
                <p>{ws.files.length ? "Try another type or search." : "Specs, screenshots and exports: drop them above."}</p>
              </Empty>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Project</th>
                    <th>Updated</th>
                    <th>Size</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <button type="button" className={styles.fileName} onClick={() => open(f, false)}>
                          <span className={styles.fileIcon}>
                            <Icon name={KIND_ICON[kindOf(f)]} size={17} />
                          </span>
                          <span>
                            <b>{f.name}</b>
                            <small>
                              v{f.version}
                              {f.encrypted && (
                                <span className={styles.sealed}>
                                  <Icon name="lock" size={12} /> Encrypted
                                </span>
                              )}
                            </small>
                          </span>
                        </button>
                      </td>
                      <td>
                        <select
                          className={pillSelectClass}
                          value={f.project_id ?? ""}
                          aria-label={`Project for ${f.name}`}
                          onChange={(e) =>
                            update((d) => {
                              const row = d.files.find((x) => x.id === f.id);
                              if (row) row.project_id = e.target.value || null;
                            })
                          }
                        >
                          <option value="">None</option>
                          {ws.projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{timeAgo(f.updated_at ?? f.created_at)}</td>
                      <td>{formatBytes(f.size)}</td>
                      <td>
                        <span className={styles.rowActions}>
                          <Button size="sm" variant="ghost" icon="download" aria-label={`Download ${f.name}`} onClick={() => open(f, true)} />
                          <Button
                            size="sm"
                            variant="ghost"
                            icon="layers"
                            aria-label={`Upload a new version of ${f.name}`}
                            onClick={() => {
                              replacing.current = f;
                              picker.current?.click();
                            }}
                          />
                          <Button size="sm" variant="ghost" icon="trash" aria-label={`Delete ${f.name}`} onClick={() => remove(f)} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
        <Card dark aria-label="Storage">
          <CardHeader title="Storage" sub={`${formatBytes(total)} of ${formatBytes(ws.profile.storage_quota)} used`} />
          {byKind.length === 0 ? (
            <Note>Nothing stored yet.</Note>
          ) : (
            <>
              <div className={styles.storage} aria-hidden="true">
                {byKind.map((x, i) => (
                  <i key={x.kind} style={{ width: `max(3px, ${(x.size / ws.profile.storage_quota) * 100}%)`, opacity: 1 - i * 0.18 }} />
                ))}
              </div>
              <ul className={styles.storageList}>
                {byKind.map((x) => (
                  <li key={x.kind}>
                    <span>{KIND_NAME[x.kind]}</span>
                    <b>{formatBytes(x.size)}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
