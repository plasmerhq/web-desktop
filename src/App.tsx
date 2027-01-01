import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { UnifiedStorage, type SearchDoc } from "@plasmerhq/storage";
import {
  AppIcon,
  AccountSettings,
  Button,
  CommandPalette,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  PlasmerProvider,
  Select,
  Switch,
  ToastProvider,
  useToast,
  type CommandItem,
} from "@plasmerhq/ui";
import { generateRecoveryKitPdf } from "./lib/recovery-kit";

type WorkspaceId = "mail" | "calendar" | "notes" | "files" | "vault" | "plaza" | "settings";

const WORKSPACES: { id: WorkspaceId; label: string; icon: "mail" | "calendar" | "notes" | "files" | "vault" | "plaza" | "settings"; hint: string }[] = [
  { id: "mail", label: "Mail", icon: "mail", hint: "Messages and drafts" },
  { id: "calendar", label: "Calendar", icon: "calendar", hint: "Events and schedules" },
  { id: "notes", label: "Notes & Tasks", icon: "notes", hint: "Notes, lists, tasks" },
  { id: "files", label: "Files & Photos", icon: "files", hint: "Plasmer Files" },
  { id: "vault", label: "Vault", icon: "vault", hint: "Passwords and keys" },
  { id: "plaza", label: "Plaza AI", icon: "plaza", hint: "Plaza Draft" },
  { id: "settings", label: "Account Settings", icon: "settings", hint: "Profile and preferences" },
];

const DEMO_ITEMS = [
  { id: "m1", title: "Welcome to Plasmer", kind: "Mail", meta: "Today" },
  { id: "n1", title: "Household checklist", kind: "Note", meta: "Updated 2h ago" },
  { id: "f1", title: "Passport scan", kind: "File", meta: "Encrypted" },
  { id: "c1", title: "Dentist appointment", kind: "Calendar", meta: "Tue 09:30" },
];

function AppInner() {
  const [workspace, setWorkspace] = useState<WorkspaceId>("mail");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [quickPrefsOpen, setQuickPrefsOpen] = useState(false);
  const [layout, setLayout] = useState("comfortable");
  const [density, setDensity] = useState("comfortable");
  const [plazaMode, setPlazaMode] = useState("draft");
  const [shortcuts, setShortcuts] = useState(true);
  const [items, setItems] = useState(DEMO_ITEMS);
  const [searchResults, setSearchResults] = useState<CommandItem[]>([]);
  const storageRef = useRef<UnifiedStorage | null>(null);
  const { push } = useToast();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const storage = await UnifiedStorage.createForWeb();
      if (cancelled) {
        await storage.close();
        return;
      }
      const docs: SearchDoc[] = DEMO_ITEMS.map((item) => ({
        id: item.id,
        kind: item.kind === "Mail" ? "message" : item.kind === "Note" ? "note" : item.kind === "File" ? "file" : "other",
        title: item.title,
        body: `${item.kind} ${item.meta}`,
        updatedAt: new Date().toISOString(),
      }));
      for (const doc of docs) await storage.indexDocument(doc);
      storageRef.current = storage;
    })();
    return () => {
      cancelled = true;
      void storageRef.current?.close();
      storageRef.current = null;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleSearchQuery(query: string) {
    const q = query.trim();
    if (!q || !storageRef.current) {
      setSearchResults([]);
      return;
    }
    const rows = await storageRef.current.search(q, 8);
    setSearchResults(rows.map((row) => ({ id: row.id, label: row.title, hint: row.kind })));
  }

  function handleResultSelect(id: string) {
    const item = DEMO_ITEMS.find((d) => d.id === id);
    if (item?.kind === "Mail") setWorkspace("mail");
    else if (item?.kind === "Note") setWorkspace("notes");
    else if (item?.kind === "File") setWorkspace("files");
    else if (item?.kind === "Calendar") setWorkspace("calendar");
  }

  const active = WORKSPACES.find((w) => w.id === workspace)!;
  const commandItems = useMemo(() => WORKSPACES.map((w) => ({ id: w.id, label: w.label, hint: w.hint })), []);

  function archiveFirst() {
    const [first, ...rest] = items;
    if (!first) return;
    setItems(rest);
    push({
      title: `Archived ${first.title}`,
      actionLabel: "Undo",
      onAction: () => setItems((cur) => [first, ...cur]),
    });
  }

  async function exportAll() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plasmer-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function makeRecoveryKit() {
    const bytes = await generateRecoveryKitPdf({
      accountEmail: "Local account (not signed in)",
      createdAt: new Date().toISOString(),
      recoveryCode: crypto.randomUUID().replace(/-/g, "").toUpperCase(),
    });
    const pdfBytes = new Uint8Array(bytes);
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plasmer-recovery-kit.pdf";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app-shell">
      <aside className="rail">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <div className="brand-name">Plasmer</div>
            <div className="plasmer-muted" style={{ fontSize: 12 }}>Personal workspace</div>
          </div>
        </div>
        <nav className="nav-list" aria-label="Workspaces">
          {WORKSPACES.map((w) => (
            <button key={w.id} className={`nav-item ${workspace === w.id ? "active" : ""}`} onClick={() => setWorkspace(w.id)} aria-current={workspace === w.id ? "page" : undefined}>
              {workspace === w.id ? <motion.span layoutId="nav-active" className="nav-active" /> : null}
              <span className="nav-icon"><AppIcon name={w.icon} size={20} /></span>
              <span className="nav-label">{w.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="topbar-left">
            <div>
              <h1 className="page-title">{active.label}</h1>
              <p className="page-subtitle">{active.hint}</p>
            </div>
          </div>
          <div className="topbar-actions">
            <button className="p-btn search-btn" onClick={() => setPaletteOpen(true)} aria-label="Open search">
              <span>Search</span>
              <span className="kbd">Ctrl K</span>
            </button>
            <Drawer open={quickPrefsOpen} onOpenChange={setQuickPrefsOpen}>
              <DrawerTrigger asChild>
                <Button variant="secondary" aria-label="Open quick preferences">Quick preferences</Button>
              </DrawerTrigger>
              <DrawerContent title="Quick preferences" description="Common workspace options. Theme is in Account Settings > Appearance.">
                <div className="p-stack" style={{ marginTop: 8 }}>
                  <div className="p-row">
                    <div>
                      <div style={{ fontWeight: 500 }}>Layout</div>
                      <div className="plasmer-muted" style={{ fontSize: 13 }}>Sidebar and reading pane.</div>
                    </div>
                    <Select ariaLabel="Layout" value={layout} onValueChange={setLayout} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
                  </div>
                  <div className="p-row">
                    <div>
                      <div style={{ fontWeight: 500 }}>Density</div>
                      <div className="plasmer-muted" style={{ fontSize: 13 }}>Spacing for lists.</div>
                    </div>
                    <Select ariaLabel="Density" value={density} onValueChange={setDensity} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
                  </div>
                  <Switch checked={shortcuts} onCheckedChange={setShortcuts} label="Keyboard shortcuts" />
                  <div className="p-row">
                    <div>
                      <div style={{ fontWeight: 500 }}>Plaza Draft mode</div>
                      <div className="plasmer-muted" style={{ fontSize: 13 }}>Draft help only.</div>
                    </div>
                    <Select ariaLabel="Plaza Draft mode" value={plazaMode} onValueChange={setPlazaMode} options={[{ value: "draft", label: "Drafts only" }, { value: "off", label: "Off" }]} />
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <Button variant="primary" onClick={() => { setWorkspace("settings"); setQuickPrefsOpen(false); }}>Open all account settings</Button>
                  </div>
                </div>
              </DrawerContent>
            </Drawer>
          </div>
        </div>

        <div className="content">
          {workspace === "settings" ? (
            <AccountSettings onExportAll={exportAll} onGenerateRecoveryKit={makeRecoveryKit} />
          ) : (
            <div className="panel-grid">
              <section className="panel">
                <h2>{active.label}</h2>
                <p>This workspace is ready for the next Plasmer release step. Data shown here is local demo content.</p>
                <ul className="list">
                  {items.map((item) => (
                    <li key={item.id}>
                      <div>
                        <div style={{ fontWeight: 500 }}>{item.title}</div>
                        <div className="meta">{item.kind}</div>
                      </div>
                      <div className="meta">{item.meta}</div>
                    </li>
                  ))}
                </ul>
                <div style={{ marginTop: 16 }}>
                  <Button variant="secondary" onClick={archiveFirst}>Archive first item</Button>
                </div>
              </section>
              <section className="panel">
                <h2>Status</h2>
                <p>Local-first sync, encrypted storage, and permission prompts are wired at the package level in this release.</p>
                <div className="p-stack" style={{ marginTop: 14 }}>
                  <div className="p-row"><span>Layout</span><span className="meta">{layout}</span></div>
                  <div className="p-row"><span>Density</span><span className="meta">{density}</span></div>
                  <div className="p-row"><span>Keyboard shortcuts</span><span className="meta">{shortcuts ? "On" : "Off"}</span></div>
                  <div className="p-row"><span>Plaza Draft</span><span className="meta">{plazaMode === "draft" ? "Drafts only" : "Off"}</span></div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={commandItems}
        onSelect={(id) => setWorkspace(id as WorkspaceId)}
        results={searchResults}
        onResultSelect={handleResultSelect}
        onQueryChange={(q) => void handleSearchQuery(q)}
      />
    </div>
  );
}

export function App() {
  return (
    <PlasmerProvider>
      <ToastProvider>
        <AppInner />
      </ToastProvider>
    </PlasmerProvider>
  );
}
