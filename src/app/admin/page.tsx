"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { Download, Plus, RotateCcw, Trash2, Upload, X } from "lucide-react";
import { isAdmin, useStore } from "@/lib/store";
import type { AppState, Currency, ReferenceLists, Role, User } from "@/lib/types";
import { download, roleLabels, uid } from "@/lib/format";
import { Avatar, Button, Card, Empty, Field, Input, PageHeader, Pill, Select } from "@/components/ui";

const tabs = ["Users", "Reference lists", "FX rates", "Data", "Audit log"] as const;
type Tab = (typeof tabs)[number];

export default function AdminPage() {
  const { currentUser } = useStore();
  const [tab, setTab] = useState<Tab>("Users");
  if (!isAdmin(currentUser)) return <Empty>Administrator access required.</Empty>;

  return (
    <>
      <PageHeader title="Administration" subtitle="Manage users, access, reference data and the workspace." />
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx("-mb-px border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap", tab === t ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink")}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Users" && <UsersTab />}
      {tab === "Reference lists" && <ListsTab />}
      {tab === "FX rates" && <FxTab />}
      {tab === "Data" && <DataTab />}
      {tab === "Audit log" && <AuditTab />}
    </>
  );
}

function UsersTab() {
  const { state, saveUser, currentUser } = useStore();
  const [editing, setEditing] = useState<User | null>(null);
  const counts = (id: string) => state.matters.filter((m) => m.ownerId === id).length;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card
        className="lg:col-span-2"
        title={`Users (${state.users.length})`}
        action={
          <Button variant="primary" onClick={() => setEditing({ id: uid("u"), name: "", email: "", title: "", role: "counsel", initials: "", active: true })}>
            <Plus size={14} /> Add user
          </Button>
        }
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-2 font-medium">User</th>
              <th className="py-2 font-medium">Role</th>
              <th className="py-2 text-right font-medium">Owned matters</th>
              <th className="py-2 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {state.users.map((u) => (
              <tr key={u.id} className={clsx(!u.active && "opacity-50")}>
                <td className="row-pad">
                  <div className="flex items-center gap-2.5">
                    <Avatar initials={u.initials} />
                    <div>
                      <div className="font-medium">{u.name} {!u.active && <Pill>Inactive</Pill>}</div>
                      <div className="text-xs text-muted">{u.title} · {u.email}</div>
                    </div>
                  </div>
                </td>
                <td className="row-pad">{roleLabels[u.role]}</td>
                <td className="row-pad tabular text-right">{counts(u.id)}</td>
                <td className="row-pad text-right">
                  <Button variant="ghost" onClick={() => setEditing(u)}>Edit</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="space-y-6">
        {editing ? (
          <UserEditor
            user={editing}
            isSelf={editing.id === currentUser.id}
            onCancel={() => setEditing(null)}
            onSave={(u) => {
              saveUser(u);
              setEditing(null);
            }}
          />
        ) : (
          <Card title="Roles & access">
            <ul className="space-y-3 text-sm">
              <li><b>Administrator</b> – full access incl. admin, delete matters.</li>
              <li><b>Legal counsel</b> – create and edit matters, notes and deadlines.</li>
              <li><b>Commercial</b> – read access to matters and the commercial dashboard.</li>
              <li><b>Viewer</b> – read-only access, e.g. finance or auditors.</li>
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}

function UserEditor({ user, isSelf, onSave, onCancel }: { user: User; isSelf: boolean; onSave: (u: User) => void; onCancel: () => void }) {
  const [u, setU] = useState(user);
  const valid = u.name.trim() && /\S+@\S+\.\S+/.test(u.email);
  const initialsFrom = (name: string) => name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <Card title={user.name ? `Edit ${user.name}` : "New user"} action={<button onClick={onCancel} aria-label="Close"><X size={16} /></button>}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ ...u, initials: u.initials || initialsFrom(u.name) });
        }}
      >
        <Field label="Full name"><Input value={u.name} onChange={(e) => setU({ ...u, name: e.target.value, initials: initialsFrom(e.target.value) })} /></Field>
        <Field label="Email"><Input type="email" value={u.email} onChange={(e) => setU({ ...u, email: e.target.value })} /></Field>
        <Field label="Job title"><Input value={u.title} onChange={(e) => setU({ ...u, title: e.target.value })} /></Field>
        <Field label="Role" hint={isSelf ? "You cannot change your own role." : undefined}>
          <Select value={u.role} disabled={isSelf} onChange={(e) => setU({ ...u, role: e.target.value as Role })}>
            {Object.entries(roleLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={u.active} disabled={isSelf} onChange={(e) => setU({ ...u, active: e.target.checked })} /> Active
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!valid}>Save</Button>
        </div>
      </form>
    </Card>
  );
}

function ListsTab() {
  const { state, updateLists } = useStore();
  const sections: { key: keyof ReferenceLists; label: string; field: "type" | "forum" | "businessUnit" }[] = [
    { key: "matterTypes", label: "Matter types", field: "type" },
    { key: "forums", label: "Forums", field: "forum" },
    { key: "businessUnits", label: "Business units", field: "businessUnit" },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {sections.map((s) => (
        <ListEditor
          key={s.key}
          title={s.label}
          items={state.lists[s.key]}
          inUse={(v) => state.matters.some((m) => m[s.field] === v)}
          onChange={(items) => updateLists({ ...state.lists, [s.key]: items })}
        />
      ))}
    </div>
  );
}

function ListEditor({ title, items, inUse, onChange }: { title: string; items: string[]; inUse: (v: string) => boolean; onChange: (items: string[]) => void }) {
  const [val, setVal] = useState("");
  return (
    <Card title={title}>
      <form
        className="mb-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = val.trim();
          if (v && !items.includes(v)) onChange([...items, v]);
          setVal("");
        }}
      >
        <Input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Add new…" />
        <Button type="submit"><Plus size={14} /></Button>
      </form>
      <ul className="divide-y divide-line">
        {items.map((it) => {
          const used = inUse(it);
          return (
            <li key={it} className="row-pad flex items-center justify-between gap-2 text-sm">
              <span>{it}</span>
              <button
                disabled={used}
                title={used ? "In use by one or more matters" : "Remove"}
                className="text-muted hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                onClick={() => onChange(items.filter((x) => x !== it))}
              >
                <Trash2 size={14} />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function FxTab() {
  const { state, updateFx } = useStore();
  const [fx, setFx] = useState(state.fxToUsd);
  return (
    <Card title="FX rates to USD" className="max-w-xl">
      <p className="mb-4 text-sm text-muted">Used to convert claim amounts into each user&apos;s reporting currency. 1 unit of currency = x USD.</p>
      <div className="grid grid-cols-2 gap-3">
        {(Object.keys(fx) as Currency[]).map((c) => (
          <Field key={c} label={c}>
            <Input type="number" step="0.0001" min={0} disabled={c === "USD"} value={fx[c]} onChange={(e) => setFx({ ...fx, [c]: Number(e.target.value) })} />
          </Field>
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="primary" onClick={() => updateFx(fx)}>Save rates</Button>
      </div>
    </Card>
  );
}

function DataTab() {
  const { state, resetDemo, importState } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card title="Export workspace">
        <p className="mb-4 text-sm text-muted">Download all matters, users and settings as JSON (backup or migration).</p>
        <Button onClick={() => download(`legal-matters-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), "application/json")}>
          <Download size={16} /> Export JSON
        </Button>
      </Card>
      <Card title="Import workspace">
        <p className="mb-4 text-sm text-muted">Replace all data with a previously exported JSON backup.</p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const parsed = JSON.parse(await f.text()) as AppState;
              if (!Array.isArray(parsed.matters) || !Array.isArray(parsed.users)) throw new Error("invalid");
              importState(parsed);
              setMsg(`Imported ${parsed.matters.length} matters.`);
            } catch {
              setMsg("Could not import – the file is not a valid backup.");
            }
            e.target.value = "";
          }}
        />
        <Button onClick={() => fileRef.current?.click()}><Upload size={16} /> Import JSON</Button>
        {msg && <p className="mt-3 text-sm">{msg}</p>}
      </Card>
      <Card title="Reset demo data">
        <p className="mb-4 text-sm text-muted">Restore the original demo dataset. All changes are lost.</p>
        <Button variant="danger" onClick={() => confirm("Reset all data to the demo dataset?") && resetDemo()}>
          <RotateCcw size={16} /> Reset
        </Button>
      </Card>
      <Card title="Storage" className="lg:col-span-3">
        <p className="text-sm text-muted">
          This version stores data in the browser (localStorage), so each browser has its own workspace. The next step is a shared
          database with single sign-on so the whole legal team works on the same data.
        </p>
      </Card>
    </div>
  );
}

function AuditTab() {
  const { state } = useStore();
  const name = (id: string) => state.users.find((u) => u.id === id)?.name ?? id;
  return (
    <Card title="Audit log">
      {state.audit.length === 0 ? (
        <Empty>No entries.</Empty>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {state.audit.slice(0, 200).map((a) => (
            <li key={a.id} className="row-pad flex gap-4">
              <span className="tabular w-40 shrink-0 text-xs text-muted">{new Date(a.at).toLocaleString("en-GB")}</span>
              <span className="w-40 shrink-0">{name(a.userId)}</span>
              <span>{a.action}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
