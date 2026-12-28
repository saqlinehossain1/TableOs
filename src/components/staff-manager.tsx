"use client";

import { Eye, EyeOff, Plus, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";
import type { StaffItem } from "@/components/admin-dashboard";
import { useAdmin } from "@/components/admin-shell";
import { StaffDeviceSheet } from "@/components/staff-device-sheet";
import {
  Field,
  FormSheet,
  PageTitle,
  useSend,
} from "@/components/ui/admin-parts";
import { Choices, Notice } from "@/components/ui/app-kit";
import { BusyButton } from "@/components/ui/staff-parts";
import { mayManagePerson } from "@/lib/owner-only";
import type { StaffDeviceItem } from "@/lib/staff-device";
import { cn } from "@/lib/utils";

const JOBS = ["WAITER", "KITCHEN", "MANAGER"] as const;
type Job = (typeof JOBS)[number];
type Filter = "ALL" | Job;

const digits = (value: string) => value.replace(/\D/g, "").slice(0, 4);

export function StaffManager({
  initialStaff,
  initialDevices,
}: {
  initialStaff: StaffItem[];
  initialDevices: StaffDeviceItem[];
}) {
  const { t, common, say, myRole } = useAdmin();
  const words = t.staff;
  const [staff, setStaff] = useState(initialStaff);
  const [devices, setDevices] = useState(initialDevices);
  const [linking, setLinking] = useState<"shared" | string | null>(null);
  const [open, setOpen] = useState<"new" | string | null>(null);
  const [shownPins, setShownPins] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const query = search.trim().toLowerCase();
  const shown = staff
    .filter(
      (person) =>
        (filter === "ALL" || person.role === filter) &&
        person.name.toLowerCase().includes(query),
    )
    .sort(
      (a, b) =>
        Number(b.role === "OWNER") - Number(a.role === "OWNER") ||
        Number(b.isActive) - Number(a.isActive),
    );
  const linkingPerson = staff.find((person) => person.id === linking);
  const phonesOf = (id: string | null) =>
    devices.filter((device) => device.staffId === id).length;
  const editing = staff.find((person) => person.id === open);
  const replace = (next: StaffItem) =>
    setStaff((all) => all.map((person) => (person.id === next.id ? next : person)));

  return (
    <>
      <PageTitle
        title={t.nav.staff}
        note={words.active(staff.filter((person) => person.isActive).length)}
      >
        <button
          type="button"
          onClick={() => setOpen("new")}
          className="ui-button is-primary"
        >
          <Plus aria-hidden className="h-5 w-5" />
          {words.add}
        </button>
      </PageTitle>

      <Notice className="mt-5">
        <p>{words.howTo}</p>
      </Notice>

      {staff.length > 8 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={words.search}
            placeholder={words.search}
            className="ui-input max-w-md"
          />
          <Choices
            label={words.job}
            value={filter}
            onChange={setFilter}
            options={[
              { id: "ALL", label: t.all },
              ...JOBS.map((id) => ({ id, label: common.roles[id] })),
            ]}
          />
        </div>
      )}

      {shown.length === 0 ? (
        <p className="mt-6">{t.noMatch}</p>
      ) : (
        <ul className="mt-5 overflow-hidden rounded-[14px] border border-(--border-subtle) bg-(--surface)">
          {shown.map((person) => {
            const mine = mayManagePerson(myRole, person.role);
            const visible = shownPins.includes(person.id);
            return (
              <li
                key={person.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-(--border-subtle) p-4 leading-snug first:border-0"
              >
                <div className="min-w-0 flex-[1_1_10rem]">
                  <p className={cn(!person.isActive && "text-(--text-muted)")}>
                    {person.name}
                  </p>
                  <p className="type-small text-(--text-muted)">
                    {common.roles[person.role]}
                    {!person.isActive && (
                      <span className="font-semibold text-(--danger-text)">
                        , {words.access}
                      </span>
                    )}
                    {person.isActive && person.role !== "OWNER" && (
                      <span
                        className={cn(!phonesOf(person.id) && "text-(--warn-text)")}
                      >
                        , {words.device.count(phonesOf(person.id))}
                      </span>
                    )}
                  </p>
                </div>
                {person.role === "OWNER" ? (
                  <p className="type-small text-(--text-muted)">{words.ownerNote}</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {!mine ? (
                      <span className="type-small text-(--text-muted)">
                        {words.managerNote}
                      </span>
                    ) : person.pin ? (
                      <>
                        <span className="text-(--text-muted)">
                          {words.pin}{" "}
                          <span className="inline-block w-12 text-center text-(--text-primary) tabular-nums">
                            {visible ? person.pin : "••••"}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setShownPins((ids) =>
                              visible
                                ? ids.filter((id) => id !== person.id)
                                : [...ids, person.id],
                            )
                          }
                          aria-label={
                            visible ? words.hidePin(person.name) : words.showPin(person.name)
                          }
                          className="ui-button is-icon"
                        >
                          {visible ? (
                            <EyeOff aria-hidden className="h-5 w-5" />
                          ) : (
                            <Eye aria-hidden className="h-5 w-5" />
                          )}
                        </button>
                      </>
                    ) : (
                      <span className="text-(--warn-text)">{words.noPin}</span>
                    )}
                    {person.isActive && (
                      <button
                        type="button"
                        onClick={() => setLinking(person.id)}
                        className="ui-button"
                      >
                        <Smartphone aria-hidden className="h-5 w-5" />
                        {words.device.phone}
                        <span className="sr-only">, {person.name}</span>
                      </button>
                    )}
                    {mine && (
                      <button
                        type="button"
                        onClick={() => setOpen(person.id)}
                        className="ui-button"
                      >
                        {t.edit}
                        <span className="sr-only">, {person.name}</span>
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[14px] border border-(--border-subtle) bg-(--surface) p-4">
        <div className="min-w-0 flex-[1_1_14rem]">
          <h2 className="font-semibold leading-snug">{words.device.sharedTitle}</h2>
          <p className="type-small text-(--text-muted)">
            {words.device.sharedNote(phonesOf(null))}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLinking("shared")}
          className="ui-button"
        >
          <Tablet aria-hidden className="h-5 w-5" />
          {words.device.tablets}
        </button>
      </div>

      {open === "new" && (
        <NewPersonSheet
          onClose={() => setOpen(null)}
          onAdded={(person) => {
            setStaff((all) => [person, ...all]);
            setOpen(null);
            // Without a linked phone the PIN is no use yet.
            setLinking(person.id);
            say(words.added(person.name));
          }}
        />
      )}
      {(linking === "shared" || linkingPerson) && (
        <StaffDeviceSheet
          key={linking}
          person={linkingPerson ?? null}
          devices={devices}
          onDevices={setDevices}
          onClose={() => setLinking(null)}
        />
      )}
      {editing && (
        <PersonSheet
          person={editing}
          onClose={() => setOpen(null)}
          onSaved={(person, text) => {
            replace(person);
            setOpen(null);
            say(text);
          }}
        />
      )}
    </>
  );
}

function PinField({ value, onChange }: { value: string; onChange: (pin: string) => void }) {
  const words = useAdmin().t.staff;
  return (
    <Field label={words.newPin} hint={words.pinHint}>
      <input
        required
        inputMode="numeric"
        autoComplete="off"
        pattern="\d{4}"
        value={value}
        onChange={(event) => onChange(digits(event.target.value))}
        className="ui-input max-w-40 tabular-nums"
      />
    </Field>
  );
}

function NewPersonSheet({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: (person: StaffItem) => void;
}) {
  const { t, common, myRole } = useAdmin();
  const words = t.staff;
  const send = useSend();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Job>("WAITER");
  const [pin, setPin] = useState("");

  return (
    <FormSheet
      title={words.newTitle}
      submitLabel={words.add}
      dirty={Boolean(name || pin)}
      onClose={onClose}
      onSubmit={async () => {
        const result = await send<{ staff: StaffItem }>(
          "POST",
          "/api/admin/staff",
          { name: name.trim(), role, pin },
          { 409: words.pinTaken },
        );
        if (!result.data) return result.error;
        onAdded(result.data.staff);
        return null;
      }}
    >
      <Field label={words.name}>
        <input
          required
          minLength={2}
          maxLength={60}
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={words.nameHint}
          className="ui-input"
        />
      </Field>
      <div>
        <Choices
          showLabel
          label={words.job}
          value={role}
          onChange={setRole}
          options={JOBS.filter((id) => mayManagePerson(myRole, id)).map((id) => ({
            id,
            label: common.roles[id],
          }))}
        />
        <p className="type-small mt-1 text-(--text-muted)">{words.jobHint[role]}</p>
      </div>
      <PinField value={pin} onChange={setPin} />
    </FormSheet>
  );
}

function PersonSheet({
  person,
  onClose,
  onSaved,
}: {
  person: StaffItem;
  onClose: () => void;
  onSaved: (person: StaffItem, text: string) => void;
}) {
  const { t } = useAdmin();
  const words = t.staff;
  const send = useSend();
  const [pin, setPin] = useState(person.pin ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function patch(body: object, text: string): Promise<string | null> {
    const result = await send<{ staff: StaffItem }>(
      "PATCH",
      `/api/admin/staff/${person.id}`,
      body,
      { 409: words.pinTaken },
    );
    if (!result.data) return result.error;
    onSaved(result.data.staff, text);
    return null;
  }

  return (
    <FormSheet
      title={person.name}
      submitLabel={t.save}
      dirty={pin !== (person.pin ?? "")}
      onClose={onClose}
      onSubmit={() => patch({ pin }, words.pinSaved(person.name))}
    >
      <PinField value={pin} onChange={setPin} />
      <div className="border-t border-(--border-subtle) pt-5">
        {error && (
          <Notice tone="danger" className="mb-3">
            {error}
          </Notice>
        )}
        <p>{person.isActive ? words.turnOffText : words.turnOnText}</p>
        <BusyButton
          busy={busy}
          className="mt-3"
          onClick={async () => {
            setBusy(true);
            setError(null);
            const failed = await patch(
              { isActive: !person.isActive },
              person.isActive ? words.isOff(person.name) : words.isOn(person.name),
            );
            if (failed) {
              setError(failed);
              setBusy(false);
            }
          }}
        >
          {person.isActive ? words.turnOff : words.turnOn}
        </BusyButton>
      </div>
    </FormSheet>
  );
}
