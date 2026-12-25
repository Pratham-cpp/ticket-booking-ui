"use client";

import { Plus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, type SubmitEvent } from "react";
import { ApiError, type Event, type EventIcon } from "@/lib/api";
import { EVENT_STYLE } from "@/lib/event-style";
import { formatPrice } from "@/lib/format";
import { MAX_ROWS, MAX_SEATS_PER_ROW, rowLabel, toRows, type Section } from "@/lib/seats";
import { authApi, getRole, useLoginId } from "@/lib/session";
import { useLoad } from "@/lib/use-load";
import { TicketFace } from "./event-card";
import { BUTTON, FIELD, LoginMessage, Message } from "./message";
import { PageSkeleton } from "./page-skeleton";

const ICONS = Object.keys(EVENT_STYLE) as EventIcon[];
const EMPTY_SECTION: Section = { rows: "5", seatsPerRow: "10", rupees: "" };
const EMPTY = { name: "", venue: "", startsAt: "", icon: "MUSIC" as EventIcon, sections: [EMPTY_SECTION] };

export function CreateEvent() {
  const loginId = useLoginId();

  if (loginId === null) return <PageSkeleton />;
  if (loginId === 0) return <LoginMessage title="Log in to create events" text="Only organizers can create events." />;
  return <OrganizersOnly key={loginId} />;
}

/** Keeps other users from filling in a form for nothing. The API checks the role again. */
function OrganizersOnly() {
  const { data: role, error, slow, retry } = useLoad(getRole);

  if (error) {
    return (
      <Message title="That didn't load" text={error}>
        <button onClick={retry} className={BUTTON}>
          Try again
        </button>
      </Message>
    );
  }
  if (!role) return <PageSkeleton slow={slow} />;
  if (role !== "ADMIN")
    return (
      <Message
        title="Organizers only"
        text="Your account can't host events yet. Ask the owner of this site for access."
      />
    );
  return <EventForm />;
}

function EventForm() {
  const router = useRouter();
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  // Unlike state, this changes at once, so even two clicks in the same instant create one event.
  const sending = useRef(false);
  const [error, setError] = useState("");
  // Sent with every try for the same details, so the API creates the event only once.
  const key = useRef("");

  function change(part: Partial<typeof EMPTY>) {
    setDraft({ ...draft, ...part });
    key.current = "";
    setError("");
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const start = new Date(draft.startsAt);
    const rows = toRows(draft.sections);
    if (start.getTime() <= Date.now()) return setError("Choose a start time in the future.");
    if (rows.length > MAX_ROWS)
      return setError(`An event can have up to ${MAX_ROWS} rows. This one has ${rows.length}.`);

    sending.current = true;
    setBusy(true);
    setError("");
    key.current ||= crypto.randomUUID();
    try {
      const created = await authApi<Event>("/events", {
        method: "POST",
        headers: { "Idempotency-Key": key.current },
        body: {
          name: draft.name.trim(),
          venue: draft.venue.trim(),
          starts_at: start.toISOString(),
          icon_code: draft.icon,
          rows,
        },
      });
      // Next.js keeps this page in memory, so empty it for the next event.
      setDraft(EMPTY);
      key.current = "";
      router.push(`/events/${created.id}`);
    } catch (cause) {
      const { status, message } = cause as ApiError;
      if (status === 0) {
        // The request may have arrived even though the answer didn't. The key makes a second try safe.
        setError("The server didn't answer. Press Create event again. It won't be created twice.");
      } else {
        setError(message);
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const preview: Event = {
    id: 0,
    name: draft.name || "Event name",
    venue: draft.venue || "Venue",
    icon_code: draft.icon,
    starts_at: draft.startsAt,
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_17rem]">
      <form onSubmit={submit} className="animate-rise">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Create an event</h1>
        <fieldset disabled={busy} className="mt-6 min-w-0 space-y-6">
          <div className="space-y-5 rounded-3xl border border-line bg-surface p-5 sm:p-8">
            <label className="block text-sm font-medium">
              Name
              <input
                value={draft.name}
                onChange={(event) => change({ name: event.target.value })}
                required
                pattern=".*\S.*"
                title="Type a name"
                maxLength={200}
                className={FIELD}
              />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                Venue
                <input
                  value={draft.venue}
                  onChange={(event) => change({ venue: event.target.value })}
                  required
                  pattern=".*\S.*"
                  title="Type a venue"
                  maxLength={200}
                  className={FIELD}
                />
              </label>
              <label className="block text-sm font-medium">
                Starts at
                <input
                  type="datetime-local"
                  value={draft.startsAt}
                  onChange={(event) => change({ startsAt: event.target.value })}
                  required
                  max="2099-12-31T23:59"
                  className={FIELD}
                />
              </label>
            </div>
            <IconPicker value={draft.icon} onChange={(icon) => change({ icon })} />
          </div>
          <SeatSections sections={draft.sections} onChange={(sections) => change({ sections })} />
        </fieldset>
        <p role="alert" className="mt-5 text-danger empty:hidden">
          {error}
        </p>
        <button
          disabled={busy}
          className={`${BUTTON} mt-6 w-full py-3.5 text-base disabled:cursor-wait disabled:opacity-60`}
        >
          {busy ? "Creating…" : "Create event"}
        </button>
      </form>
      <aside aria-label="Preview" className="sticky top-24 hidden animate-rise lg:block">
        <p className="mb-3 text-sm text-muted">How visitors will see it</p>
        <div className="group overflow-hidden rounded-2xl border border-line bg-surface">
          <TicketFace event={preview} eager />
        </div>
      </aside>
    </div>
  );
}

function IconPicker({ value, onChange }: { value: EventIcon; onChange: (icon: EventIcon) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">Kind of event</legend>
      <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {ICONS.map((icon) => (
          <label
            key={icon}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-line py-3 text-[0.6875rem] text-muted transition-colors hover:border-foreground has-checked:border-accent has-checked:bg-accent/10 has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="icon"
              checked={icon === value}
              onChange={() => onChange(icon)}
              className="sr-only"
            />
            <Image src={EVENT_STYLE[icon].image} alt="" width={64} height={64} className="size-8" />
            {icon[0] + icon.slice(1).toLowerCase()}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const SECTION_FIELDS = [
  { key: "rows", label: "Rows", min: 1, max: MAX_ROWS, step: 1 },
  { key: "seatsPerRow", label: "Seats per row", min: 1, max: MAX_SEATS_PER_ROW, step: 1 },
  { key: "rupees", label: "Price (₹)", min: 0, max: 1_000_000, step: 0.01 },
] as const;

/** Reads a number while it is still being typed, and keeps a slip like 5000 rows from filling the page. */
const typed = (text: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(text)) || 0));

function SeatSections({ sections, onChange }: { sections: Section[]; onChange: (sections: Section[]) => void }) {
  const layout = sections.map((section) => ({
    rows: typed(section.rows, MAX_ROWS),
    seats: typed(section.seatsPerRow, MAX_SEATS_PER_ROW),
    price: section.rupees === "" ? "No price yet" : formatPrice(Math.round(Number(section.rupees) * 100)),
  }));
  const total = layout.reduce((sum, { rows, seats }) => sum + rows * seats, 0);
  const firstRow = (index: number) => layout.slice(0, index).reduce((sum, { rows }) => sum + rows, 0);

  return (
    <div className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-bold tracking-tight">Seats</h2>
        <p aria-live="polite" className="text-sm text-muted">
          {total} in total
        </p>
      </div>
      <p className="mt-1 text-sm text-muted">Start with the section closest to the stage. Rows are named A, B, C…</p>

      <ul className="mt-5 space-y-3">
        {sections.map((section, index) => (
          <li key={index} className="flex animate-rise items-end gap-2 sm:gap-3">
            {SECTION_FIELDS.map(({ key, label, ...limits }) => (
              <label key={key} className="min-w-0 flex-1 text-xs font-medium sm:text-sm">
                {label}
                <input
                  type="number"
                  value={section[key]}
                  onChange={(event) => onChange(sections.with(index, { ...section, [key]: event.target.value }))}
                  required
                  {...limits}
                  className={`${FIELD} px-3`}
                />
              </label>
            ))}
            {sections.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(sections.toSpliced(index, 1))}
                aria-label={`Remove section ${index + 1}`}
                className="mb-1.5 cursor-pointer rounded-full p-2 text-muted transition-colors hover:bg-background hover:text-foreground"
              >
                <X aria-hidden size={18} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {sections.length < MAX_ROWS && (
        <button
          type="button"
          onClick={() => onChange([...sections, EMPTY_SECTION])}
          className="mt-4 flex cursor-pointer items-center gap-1.5 text-sm font-medium text-accent"
        >
          <Plus aria-hidden size={16} />
          Add a section with another price
        </button>
      )}

      {total > 0 && (
        <div className="mt-6 rounded-2xl bg-background px-4 py-6 text-center text-xs text-muted">
          <div aria-hidden className="mx-auto mb-5 h-3 w-1/2 rounded-t-[100%] border-t-4 border-accent/60" />
          {layout.map(({ rows, seats, price }, index) => {
            if (rows * seats === 0) return null;
            const first = rowLabel(firstRow(index));
            const last = rowLabel(firstRow(index) + rows - 1);
            return (
              <div key={index} className="mt-5">
                <p>
                  <strong className="text-foreground">{price}</strong> ·{" "}
                  {rows === 1 ? `Row ${first}` : `Rows ${first} to ${last}`}
                </p>
                {/* One dot per seat, drawn as a repeating background because there can be thousands. */}
                <div
                  aria-hidden
                  className="mx-auto mt-2 max-w-full"
                  style={{
                    width: seats * 14,
                    height: rows * 12,
                    backgroundImage: "radial-gradient(closest-side, currentColor 65%, transparent 72%)",
                    backgroundSize: `${100 / seats}% 12px`,
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
