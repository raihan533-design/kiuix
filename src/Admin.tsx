import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
ArrowDown,
ArrowLeft,
ArrowUp,
Check,
Eye,
EyeOff,
KeyRound,
LogOut,
Pencil,
Plus,
Trash2,
X,
} from "lucide-react";
import { api } from "./api";
import type { Settings, UgcItem } from "./types";

const CATEGORIES = ["Beauty & skincare", "Fashion", "Gadget", "Food", "App", "Fitness", "Other"];

const inputCls =
  "w-full rounded-xl border border-[var(--border)] bg-black/40 px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/30 outline-none transition focus:border-[var(--accent)]";
const labelCls = "mb-1.5 block text-sm font-medium text-white/85";
const hintCls = "mt-1.5 text-xs leading-relaxed text-[var(--dim)]";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      {children}
      {hint ? <p className={hintCls}>{hint}</p> : null}
    </div>
  );
}

function Notice({ message }: { message: { kind: "ok" | "err"; text: string } | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className={`fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl pb-safe ${
        message.kind === "ok"
          ? "border-[var(--accent)] bg-[#0a1f18] text-[var(--accent)]"
          : "border-red-400/50 bg-[#220d0d] text-red-200"
      }`}
    >
      {message.text}
    </div>
  );
}

export function Admin() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const show = (kind: "ok" | "err", text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(null), 4200);
  };

  const status = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => api.adminStatus(),
  });

  const refreshStatus = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-status"] });
    queryClient.invalidateQueries({ queryKey: ["admin-data"] });
  };

  const logout = useMutation({
    mutationFn: () => api.logout(),
    onSettled: () => {
      queryClient.removeQueries({ queryKey: ["admin-data"] });
      refreshStatus();
      show("ok", "Logged out.");
    },
  });

  const authed = status.data?.authed === true;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] pt-safe">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <div>
            <p className="font-display text-xl font-bold">
              <span className="lowercase">kiuix</span><span className="text-[var(--accent)]">.</span>
              <span className="ml-2 align-middle text-sm font-medium text-[var(--dim)]">Admin</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="#top"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 text-sm text-white/80 transition hover:border-[var(--accent)] hover:text-white"
            >
              <ArrowLeft size={15} aria-hidden /> View site
            </a>
            {authed ? (
              <button
                type="button"
                onClick={() => logout.mutate()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 text-sm text-white/80 transition hover:border-red-300 hover:text-red-200"
              >
                <LogOut size={15} aria-hidden /> Log out
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-8">
        {status.isPending ? (
          <p className="text-[var(--dim)]">Loading admin…</p>
        ) : status.error ? (
          <div>
            <p className="text-[var(--dim)]">Admin could not load.</p>
            <button
              type="button"
              onClick={() => status.refetch()}
              className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)]"
            >
              Try again
            </button>
          </div>
        ) : !authed ? (
          <AuthForm
            passwordSet={status.data?.passwordSet === true}
            databaseConfigured={status.data?.databaseConfigured === true}
            setupNeeded={status.data?.setupNeeded}
            onAuthed={refreshStatus}
            show={show}
          />
        ) : (
          <Panel show={show} />
        )}
      </main>
      <Notice message={notice} />
    </div>
  );
}

function AuthForm({
  passwordSet,
  databaseConfigured,
  setupNeeded,
  onAuthed,
  show,
}: {
  passwordSet: boolean;
  databaseConfigured: boolean;
  setupNeeded?: string;
  onAuthed: () => void;
  show: (kind: "ok" | "err", text: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [error, setError] = useState("");

  const submit = useMutation({
    mutationFn: async () =>
      passwordSet
        ? await api.login({ password })
        : await api.setupPassword({ password, setupToken }),
    onSuccess: () => {
      onAuthed();
      show("ok", passwordSet ? "Welcome back." : "Password saved. You are logged in.");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Something went wrong."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!passwordSet && password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    submit.mutate();
  };

  return (
    <div className="mx-auto max-w-md pt-6">
      <KeyRound size={28} className="text-[var(--accent)]" aria-hidden />
      <h1 className="font-display mt-4 text-3xl font-semibold">
        {passwordSet ? "Admin login" : "Set your admin password"}
      </h1>
      <p className="mt-2 leading-relaxed text-[var(--dim)]">
        {passwordSet
          ? "Enter your password to update UGC ads and website text."
          : "First time here: choose a password only you know. You will use it every time you open the admin panel. Keep it safe — there is no reset button."}
      </p>
      {!databaseConfigured ? (
        <p role="alert" className="mt-6 rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200">
          {setupNeeded ??
            "Admin database is not configured yet. Add DATABASE_URL, SETUP_TOKEN and SESSION_SECRET in Vercel, then redeploy."}
        </p>
      ) : null}
      <form onSubmit={onSubmit} className="mt-7 space-y-4">
        <Field label={passwordSet ? "Password" : "New password (at least 6 characters)"}>
          <input
            type="password"
            aria-label={passwordSet ? "Password" : "New password"}
            autoComplete={passwordSet ? "current-password" : "new-password"}
            className={inputCls}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        {!passwordSet ? (
          <Field
            label="Setup token"
            hint="The SETUP_TOKEN value set in Vercel environment variables. This stops anyone else claiming the admin first."
          >
            <input
              type="password"
              aria-label="Setup token"
              autoComplete="off"
              className={inputCls}
              value={setupToken}
              onChange={(e) => setSetupToken(e.target.value)}
              required
            />
          </Field>
        ) : null}
        {!passwordSet ? (
          <Field label="Type the password again">
            <input
              type="password"
              aria-label="Confirm new password"
              autoComplete="new-password"
              className={inputCls}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </Field>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={submit.isPending}
          className="min-h-12 w-full rounded-full bg-[var(--accent)] text-sm font-semibold text-[var(--on-accent)] transition hover:bg-white disabled:opacity-60"
        >
          {submit.isPending
            ? "Please wait…"
            : passwordSet
              ? "Log in"
              : "Save password & open admin"}
        </button>
      </form>
    </div>
  );
}

function Panel({
  show,
}: {
  show: (kind: "ok" | "err", text: string) => void;
}) {
  const [tab, setTab] = useState<"ugc" | "site" | "password">("ugc");
  const data = useQuery({
    queryKey: ["admin-data"],
    queryFn: () => api.getAdminData(),
  });

  if (data.isPending) return <p className="text-[var(--dim)]">Loading your content…</p>;
  if (data.error || !data.data) {
    return (
      <div>
        <p className="text-[var(--dim)]">Content could not load. Your session may have expired.</p>
        <button
          type="button"
          onClick={() => data.refetch()}
          className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)]"
        >
          Try again
        </button>
      </div>
    );
  }

  const tabs = [
    { id: "ugc" as const, label: "UGC ads" },
    { id: "site" as const, label: "Website text" },
    { id: "password" as const, label: "Password" },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-11 rounded-full border px-5 text-sm transition ${
              tab === t.id
                ? "border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
                : "border-[var(--border)] text-[var(--dim)] hover:border-[var(--accent)] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "ugc" ? (
          <UgcManager items={data.data.ugc} show={show} />
        ) : tab === "site" ? (
          <SettingsForm initial={data.data.settings} show={show} />
        ) : (
          <PasswordForm show={show} />
        )}
      </div>
    </div>
  );
}

// ---------------- UGC manager ----------------

type UgcDraft = {
  id: number | null;
  title: string;
  category: string;
  hook: string;
  videoUrl: string;
  thumbnailUrl: string;
  visible: boolean;
};

const emptyDraft: UgcDraft = {
  id: null,
  title: "",
  category: "Beauty & skincare",
  hook: "",
  videoUrl: "",
  thumbnailUrl: "",
  visible: true,
};

function UgcManager({
  items,
  show,
}: {
  items: UgcItem[];
  show: (kind: "ok" | "err", text: string) => void;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<UgcDraft | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-data"] });
    queryClient.invalidateQueries({ queryKey: ["site"] });
  };

  const save = useMutation({
    mutationFn: (d: UgcDraft) => api.saveUgc(d),
    onSuccess: (_r, d) => {
      setDraft(null);
      refresh();
      show("ok", d.id ? "UGC ad updated. The website now shows the new version." : "UGC ad added to the website.");
    },
    onError: (e) => show("err", e instanceof Error ? e.message : "Could not save. Try again."),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteUgc({ id }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      refresh();
      show("ok", "UGC ad deleted.");
    },
    onError: (e) => show("err", e instanceof Error ? e.message : "Could not delete. Try again."),
  });

  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.reorderUgc({ ids }),
    onSuccess: refresh,
    onError: (e) => show("err", e instanceof Error ? e.message : "Could not reorder. Try again."),
  });

  const move = (index: number, dir: -1 | 1) => {
    const ids = items.map((i) => i.id);
    const target = index + dir;
    if (target < 0 || target >= ids.length) return;
    const a = ids[index];
    const b = ids[target];
    if (a === undefined || b === undefined) return;
    ids[index] = b;
    ids[target] = a;
    reorder.mutate(ids);
  };

  const toggleVisible = (item: UgcItem) =>
    save.mutate({
      id: item.id,
      title: item.title,
      category: item.category,
      hook: item.hook,
      videoUrl: item.videoUrl,
      thumbnailUrl: item.thumbnailUrl,
      visible: !item.visible,
    });

  return (
    <section aria-label="UGC ads manager">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold">UGC ads</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Paste a YouTube, Vimeo, Google Drive, or direct MP4 link. Changes appear on the
            website right after saving.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDraft({ ...emptyDraft })}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] transition hover:bg-white"
        >
          <Plus size={16} aria-hidden /> Add UGC ad
        </button>
      </div>

      {draft ? (
        <UgcForm
          draft={draft}
          setDraft={setDraft}
          saving={save.isPending}
          onSave={() => save.mutate(draft)}
        />
      ) : null}

      <ul className="mt-6 space-y-3">
        {items.map((item, index) => (
          <li
            key={item.id}
            className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 ${
              item.visible ? "" : "opacity-55"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.title}</p>
                <p className="mt-0.5 text-xs text-[var(--dim)]">
                  {item.category}
                  {item.videoUrl ? " · video linked" : " · demo concept (no video yet)"}
                  {item.visible ? "" : " · hidden"}
                </p>
                {item.hook ? (
                  <p className="mt-1.5 truncate text-sm text-white/70">{item.hook}</p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${item.title} up`}
                  disabled={index === 0 || reorder.isPending}
                  onClick={() => move(index, -1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] text-white/75 transition hover:border-[var(--accent)] disabled:opacity-30"
                >
                  <ArrowUp size={16} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${item.title} down`}
                  disabled={index === items.length - 1 || reorder.isPending}
                  onClick={() => move(index, 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] text-white/75 transition hover:border-[var(--accent)] disabled:opacity-30"
                >
                  <ArrowDown size={16} aria-hidden />
                </button>
              </div>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                aria-label={`Edit ${item.title}`}
                onClick={() =>
                  setDraft({
                    id: item.id,
                    title: item.title,
                    category: item.category,
                    hook: item.hook,
                    videoUrl: item.videoUrl,
                    thumbnailUrl: item.thumbnailUrl,
                    visible: item.visible,
                  })
                }
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-sm transition hover:border-[var(--accent)]"
              >
                <Pencil size={14} aria-hidden /> Edit
              </button>
              <button
                type="button"
                aria-label={`${item.visible ? "Hide" : "Show"} ${item.title}`}
                onClick={() => toggleVisible(item)}
                disabled={save.isPending}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-sm transition hover:border-[var(--accent)]"
              >
                {item.visible ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />}
                {item.visible ? "Hide" : "Show"}
              </button>
              {confirmDeleteId === item.id ? (
                <>
                  <button
                    type="button"
                    onClick={() => remove.mutate(item.id)}
                    disabled={remove.isPending}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-red-500 px-4 text-sm font-semibold text-white"
                  >
                    <Trash2 size={14} aria-hidden /> Yes, delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="inline-flex min-h-10 items-center rounded-full border border-[var(--border)] px-4 text-sm"
                  >
                    Keep it
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  aria-label={`Delete ${item.title}`}
                  onClick={() => setConfirmDeleteId(item.id)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-sm text-red-200 transition hover:border-red-300"
                >
                  <Trash2 size={14} aria-hidden /> Delete
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {items.length === 0 ? (
        <p className="mt-6 text-[var(--dim)]">No UGC ads yet. Tap “Add UGC ad” to add your first one.</p>
      ) : null}
    </section>
  );
}

function UgcForm({
  draft,
  setDraft,
  saving,
  onSave,
}: {
  draft: UgcDraft;
  setDraft: (d: UgcDraft | null) => void;
  saving: boolean;
  onSave: () => void;
}) {
  const set = (patch: Partial<UgcDraft>) => setDraft({ ...draft, ...patch });
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setError("Give the ad a title first.");
      return;
    }
    if (!draft.category.trim()) {
      setError("Pick or write a category.");
      return;
    }
    setError("");
    onSave();
  };

  return (
    <form
      onSubmit={submit}
      className="mt-6 space-y-4 rounded-2xl border border-[var(--accent)]/50 bg-[var(--surface)] p-5"
      aria-label={draft.id ? "Edit UGC ad" : "Add UGC ad"}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold">
          {draft.id ? "Edit UGC ad" : "New UGC ad"}
        </h3>
        <button
          type="button"
          aria-label="Cancel editing"
          onClick={() => setDraft(null)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)]"
        >
          <X size={16} aria-hidden />
        </button>
      </div>

      <Field label="Title">
        <input
          aria-label="UGC ad title"
          className={inputCls}
          placeholder="e.g. Skincare serum — morning routine"
          value={draft.title}
          maxLength={120}
          onChange={(e) => set({ title: e.target.value })}
        />
      </Field>

      <Field label="Category" hint="Choose one, or type your own. The website filter uses these names.">
        <input
          aria-label="UGC ad category"
          className={inputCls}
          list="kiuix-categories"
          value={draft.category}
          maxLength={60}
          onChange={(e) => set({ category: e.target.value })}
        />
        <datalist id="kiuix-categories">
          {CATEGORIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>

      <Field label="Hook line" hint="The first line of the ad — the sentence that stops the scroll.">
        <input
          aria-label="UGC ad hook line"
          className={inputCls}
          placeholder="e.g. “I stopped buying X after this…”"
          value={draft.hook}
          maxLength={200}
          onChange={(e) => set({ hook: e.target.value })}
        />
      </Field>

      <Field
        label="Video link"
        hint="Paste a YouTube (Shorts works), Vimeo, Google Drive share link, or a direct .mp4 link. Leave empty to keep it as a demo concept slot."
      >
        <input
          aria-label="UGC ad video link"
          className={inputCls}
          placeholder="https://youtube.com/shorts/…"
          inputMode="url"
          value={draft.videoUrl}
          maxLength={900}
          onChange={(e) => set({ videoUrl: e.target.value })}
        />
      </Field>

      <Field label="Thumbnail image link (optional)" hint="A picture link shown before the video plays. YouTube links get a thumbnail automatically.">
        <input
          aria-label="UGC ad thumbnail image link"
          className={inputCls}
          placeholder="https://…/photo.jpg"
          inputMode="url"
          value={draft.thumbnailUrl}
          maxLength={900}
          onChange={(e) => set({ thumbnailUrl: e.target.value })}
        />
      </Field>

      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          aria-label="Show this UGC ad on the website"
          checked={draft.visible}
          onChange={(e) => set({ visible: e.target.checked })}
          className="h-5 w-5 accent-[#9fe8d4]"
        />
        Show this ad on the website
      </label>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent)] text-sm font-semibold text-[var(--on-accent)] transition hover:bg-white disabled:opacity-60"
        >
          <Check size={16} aria-hidden />
          {saving ? "Saving…" : draft.id ? "Save changes" : "Add to website"}
        </button>
        <button
          type="button"
          onClick={() => setDraft(null)}
          className="min-h-12 rounded-full border border-[var(--border)] px-5 text-sm"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ---------------- Website text ----------------

function ServiceEditor({
  label,
  services,
  onChange,
}: {
  label: string;
  services: Settings["automationServices"];
  onChange: (s: Settings["automationServices"]) => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="space-y-3">
        {services.map((s, i) => (
          <div key={i} className="rounded-2xl border border-[var(--border)] bg-black/30 p-4">
            <div className="flex items-center gap-2">
              <input
                aria-label={`${label} ${i + 1} title`}
                className={inputCls}
                placeholder="Service name"
                value={s.title}
                maxLength={90}
                onChange={(e) =>
                  onChange(services.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))
                }
              />
              <button
                type="button"
                aria-label={`Remove ${s.title || `service ${i + 1}`}`}
                onClick={() => onChange(services.filter((_, j) => j !== i))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-red-200"
              >
                <Trash2 size={15} aria-hidden />
              </button>
            </div>
            <textarea
              aria-label={`${label} ${i + 1} description`}
              className={`${inputCls} mt-2.5 min-h-20`}
              placeholder="Short description"
              value={s.description}
              maxLength={320}
              onChange={(e) =>
                onChange(
                  services.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)),
                )
              }
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...services, { title: "", description: "" }])}
        className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-sm transition hover:border-[var(--accent)]"
      >
        <Plus size={14} aria-hidden /> Add service
      </button>
    </div>
  );
}

function SettingsForm({
  initial,
  show,
}: {
  initial: Settings;
  show: (kind: "ok" | "err", text: string) => void;
}) {
  const queryClient = useQueryClient();
  const [s, setS] = useState<Settings>(initial);
  const set = (patch: Partial<Settings>) => setS((prev) => ({ ...prev, ...patch }));

  const save = useMutation({
    mutationFn: () =>
      api.saveSettings({
        settings: {
          ...s,
          automationServices: s.automationServices.filter((x) => x.title.trim()),
          ugcServices: s.ugcServices.filter((x) => x.title.trim()),
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      queryClient.invalidateQueries({ queryKey: ["site"] });
      show("ok", "Website text saved. Open “View site” to see it live.");
    },
    onError: (e) => show("err", e instanceof Error ? e.message : "Could not save. Try again."),
  });

  const text = (
    label: string,
    key: keyof Settings,
    opts: { hint?: string; placeholder?: string; area?: boolean; max?: number } = {},
  ) => (
    <Field label={label} hint={opts.hint}>
      {opts.area ? (
        <textarea
          aria-label={label}
          className={`${inputCls} min-h-24`}
          placeholder={opts.placeholder}
          value={String(s[key])}
          maxLength={opts.max}
          onChange={(e) => set({ [key]: e.target.value } as Partial<Settings>)}
        />
      ) : (
        <input
          aria-label={label}
          className={inputCls}
          placeholder={opts.placeholder}
          value={String(s[key])}
          maxLength={opts.max}
          onChange={(e) => set({ [key]: e.target.value } as Partial<Settings>)}
        />
      )}
    </Field>
  );

  const section = (title: string, children: ReactNode) => (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );

  return (
    <form
      aria-label="Website text settings"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-5"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold">Website text</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Edit anything, then tap “Save website text” at the bottom.
        </p>
      </div>

      {section(
        "Hero (top of the site)",
        <>
          {text("Small line above headline", "heroEyebrow", { max: 80 })}
          {text("Headline", "heroHeadline", {
            hint: "Two short sentences work best — each one gets its own line.",
            max: 140,
          })}
          {text("Subtext", "heroSubtext", { area: true, max: 420 })}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("Main button text", "heroCtaText", { max: 50 })}
            {text("Main button link", "heroCtaLink", { placeholder: "https://wa.me/…" })}
          </div>
          {text("Second button text", "heroSecondaryText", { max: 50 })}
          {text("Hero video link (optional)", "heroVideoUrl", {
            hint: "Leave empty to use the built-in hero video. A direct .mp4 link works best as a background.",
            placeholder: "https://…/video.mp4",
          })}
        </>,
      )}

      {section(
        "AI automation services",
        <>
          {text("Section title", "automationTitle", { max: 90 })}
          {text("Section intro", "automationIntro", { area: true, max: 420 })}
          <ServiceEditor
            label="Automation service list"
            services={s.automationServices}
            onChange={(v) => set({ automationServices: v })}
          />
        </>,
      )}

      {section(
        "UGC ad services",
        <>
          {text("Section title", "ugcTitle", { max: 90 })}
          {text("Section intro", "ugcIntro", { area: true, max: 420 })}
          <ServiceEditor
            label="UGC service list"
            services={s.ugcServices}
            onChange={(v) => set({ ugcServices: v })}
          />
        </>,
      )}

      {section(
        "UGC collection heading",
        <>
          {text("Collection title", "collectionTitle", { max: 90 })}
          {text("Collection intro", "collectionIntro", { area: true, max: 420 })}
        </>,
      )}

      {section(
        "Founder",
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("Your name", "founderName", { max: 80 })}
            {text("Your role", "founderRole", { max: 90 })}
          </div>
          {text("About you", "founderBio", { area: true, max: 700 })}
          {text("Your photo link (optional)", "founderPhotoUrl", {
            hint: "Leave empty to keep the current photo. Paste a direct image link to change it.",
            placeholder: "https://…/photo.jpg",
          })}
        </>,
      )}

      {section(
        "Contact",
        <>
          {text("Contact headline", "contactTitle", { max: 120 })}
          {text("Contact text", "contactText", { area: true, max: 420 })}
          {text("WhatsApp link", "whatsappUrl", { placeholder: "https://wa.me/8801…" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("Instagram link", "instagramUrl", { placeholder: "https://instagram.com/…" })}
            {text("Instagram name shown", "instagramHandle", { placeholder: "@kiui_x", max: 60 })}
          </div>
          {text("Email address", "email", { placeholder: "hello@kiuix.shop", max: 120 })}
          {text("Footer line", "footerText", { max: 200 })}
        </>,
      )}

      <button
        type="submit"
        disabled={save.isPending}
        className="sticky bottom-4 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] py-3.5 text-sm font-semibold text-[var(--on-accent)] shadow-2xl transition hover:bg-white disabled:opacity-60"
      >
        <Check size={16} aria-hidden />
        {save.isPending ? "Saving…" : "Save website text"}
      </button>
    </form>
  );
}

function PasswordForm({
  show,
}: {
  show: (kind: "ok" | "err", text: string) => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const change = useMutation({
    mutationFn: () =>
      api.changePassword({ currentPassword: current, newPassword: next }),
    onSuccess: () => {
      setCurrent("");
      setNext("");
      setConfirm("");
      show("ok", "Password changed.");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not change password."),
  });

  return (
    <section aria-label="Change password" className="max-w-md">
      <h2 className="font-display text-2xl font-semibold">Change password</h2>
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          if (next !== confirm) {
            setError("The two new passwords do not match.");
            return;
          }
          change.mutate();
        }}
      >
        <Field label="Current password">
          <input
            type="password"
            aria-label="Current password"
            autoComplete="current-password"
            className={inputCls}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
          />
        </Field>
        <Field label="New password (at least 6 characters)">
          <input
            type="password"
            aria-label="New password"
            autoComplete="new-password"
            className={inputCls}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            required
          />
        </Field>
        <Field label="Type the new password again">
          <input
            type="password"
            aria-label="Confirm new password"
            autoComplete="new-password"
            className={inputCls}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </Field>
        {error ? (
          <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={change.isPending}
          className="min-h-12 w-full rounded-full bg-[var(--accent)] text-sm font-semibold text-[var(--on-accent)] transition hover:bg-white disabled:opacity-60"
        >
          {change.isPending ? "Changing…" : "Change password"}
        </button>
      </form>
    </section>
  );
}
