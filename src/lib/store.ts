import "server-only";
import { neon } from "@neondatabase/serverless";

export type BookingStatus =
  | "held" // slot reserved, waiting for payment
  | "processing" // payment verified, booking in Calendly
  | "confirmed" // booked in Calendly
  | "needs_attention" // money may have been taken but the booking is not in Calendly: counsellor follows up
  | "released" // couldn't book, so the payment was never captured; Razorpay refunds it automatically
  | "expired"; // hold timed out without payment

export type Booking = {
  id: string;
  serviceId: string;
  startTime: string; // ISO UTC
  endTime: string; // ISO UTC
  name: string;
  email: string;
  phone: string;
  childAge: string;
  concern: string;
  timezone: string;
  amountInr: number;
  status: BookingStatus;
  holdExpiresAt: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  calendlyInviteeUri: string | null;
  cancelUrl: string | null;
  rescheduleUrl: string | null;
  note: string | null;
  createdAt: string;
};

export type NewBooking = Omit<
  Booking,
  "status" | "razorpayOrderId" | "razorpayPaymentId" | "calendlyInviteeUri" | "cancelUrl" | "rescheduleUrl" | "note" | "createdAt"
>;

export class SlotTakenError extends Error {
  constructor() {
    super("This time slot was just taken. Please pick another one.");
  }
}

export interface Store {
  /** Ranges that are held or booked through this site (non-expired). */
  activeRanges(fromIso: string, toIso: string): Promise<{ start: string; end: string }[]>;
  /** Atomically create a hold; throws SlotTakenError on overlap. */
  createHold(b: NewBooking): Promise<Booking>;
  get(id: string): Promise<Booking | null>;
  getByOrderId(orderId: string): Promise<Booking | null>;
  update(id: string, patch: Partial<Booking>): Promise<void>;
  /** Move status from one of `from` to `to`; returns true if this caller won the transition. */
  transition(id: string, from: BookingStatus[], to: BookingStatus, patch?: Partial<Booking>): Promise<boolean>;
}

const ACTIVE: BookingStatus[] = ["held", "processing", "confirmed", "needs_attention"];
const isActive = (b: Booking, now = Date.now()) =>
  ACTIVE.includes(b.status) && !(b.status === "held" && Date.parse(b.holdExpiresAt) < now);
const overlaps = (aS: string, aE: string, bS: string, bE: string) =>
  Date.parse(aS) < Date.parse(bE) && Date.parse(bS) < Date.parse(aE);

// ---------- In-memory store (local development without DATABASE_URL) ----------

const g = globalThis as unknown as { __parmeBookings?: Map<string, Booking> };

class MemoryStore implements Store {
  private m = (g.__parmeBookings ??= new Map());

  async activeRanges(from: string, to: string) {
    return [...this.m.values()]
      .filter((b) => isActive(b) && overlaps(b.startTime, b.endTime, from, to))
      .map((b) => ({ start: b.startTime, end: b.endTime }));
  }
  async createHold(nb: NewBooking) {
    for (const b of this.m.values()) {
      if (isActive(b) && overlaps(b.startTime, b.endTime, nb.startTime, nb.endTime)) throw new SlotTakenError();
    }
    const b: Booking = {
      ...nb,
      status: "held",
      razorpayOrderId: null,
      razorpayPaymentId: null,
      calendlyInviteeUri: null,
      cancelUrl: null,
      rescheduleUrl: null,
      note: null,
      createdAt: new Date().toISOString(),
    };
    this.m.set(b.id, b);
    return b;
  }
  async get(id: string) {
    return this.m.get(id) ?? null;
  }
  async getByOrderId(orderId: string) {
    return [...this.m.values()].find((b) => b.razorpayOrderId === orderId) ?? null;
  }
  async update(id: string, patch: Partial<Booking>) {
    const b = this.m.get(id);
    if (b) this.m.set(id, { ...b, ...patch });
  }
  async transition(id: string, from: BookingStatus[], to: BookingStatus, patch: Partial<Booking> = {}) {
    const b = this.m.get(id);
    if (!b || !from.includes(b.status)) return false;
    this.m.set(id, { ...b, ...patch, status: to });
    return true;
  }
}

// ---------- Postgres store (Neon) ----------

type Row = Record<string, unknown>;
const toIso = (v: unknown) => (v instanceof Date ? v.toISOString() : v == null ? null : String(v));

function fromRow(r: Row): Booking {
  return {
    id: String(r.id),
    serviceId: String(r.service_id),
    startTime: toIso(r.start_time)!,
    endTime: toIso(r.end_time)!,
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone),
    childAge: String(r.child_age ?? ""),
    concern: String(r.concern ?? ""),
    timezone: String(r.timezone),
    amountInr: Number(r.amount_inr),
    status: r.status as BookingStatus,
    holdExpiresAt: toIso(r.hold_expires_at)!,
    razorpayOrderId: (r.razorpay_order_id as string) ?? null,
    razorpayPaymentId: (r.razorpay_payment_id as string) ?? null,
    calendlyInviteeUri: (r.calendly_invitee_uri as string) ?? null,
    cancelUrl: (r.cancel_url as string) ?? null,
    rescheduleUrl: (r.reschedule_url as string) ?? null,
    note: (r.note as string) ?? null,
    createdAt: toIso(r.created_at)!,
  };
}

const COLUMNS: Record<string, string> = {
  status: "status",
  razorpayOrderId: "razorpay_order_id",
  razorpayPaymentId: "razorpay_payment_id",
  calendlyInviteeUri: "calendly_invitee_uri",
  cancelUrl: "cancel_url",
  rescheduleUrl: "reschedule_url",
  note: "note",
  holdExpiresAt: "hold_expires_at",
};

class PgStore implements Store {
  private sql;
  private ready: Promise<void> | null = null;
  constructor(url: string) {
    this.sql = neon(url);
  }

  private ensure() {
    // The exclusion constraint makes overlapping holds impossible, even under concurrent requests.
    this.ready ??= (async () => {
      await this.sql`
        CREATE TABLE IF NOT EXISTS bookings (
          id text PRIMARY KEY,
          service_id text NOT NULL,
          start_time timestamptz NOT NULL,
          end_time timestamptz NOT NULL,
          name text NOT NULL,
          email text NOT NULL,
          phone text NOT NULL,
          child_age text,
          concern text,
          timezone text NOT NULL,
          amount_inr integer NOT NULL,
          status text NOT NULL,
          hold_expires_at timestamptz NOT NULL,
          razorpay_order_id text UNIQUE,
          razorpay_payment_id text,
          calendly_invitee_uri text,
          cancel_url text,
          reschedule_url text,
          note text,
          created_at timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT no_overlapping_active_slots
            EXCLUDE USING gist (tstzrange(start_time, end_time) WITH &&)
            WHERE (status IN ('held','processing','confirmed','needs_attention'))
        )`;
    })().catch((e) => {
      this.ready = null;
      throw e;
    });
    return this.ready;
  }

  private async expireHolds() {
    await this.sql`UPDATE bookings SET status = 'expired' WHERE status = 'held' AND hold_expires_at < now()`;
  }

  async activeRanges(from: string, to: string) {
    await this.ensure();
    await this.expireHolds();
    const rows = (await this.sql`
      SELECT start_time, end_time FROM bookings
      WHERE status IN ('held','processing','confirmed','needs_attention')
        AND start_time < ${to} AND end_time > ${from}`) as Row[];
    return rows.map((r) => ({ start: toIso(r.start_time)!, end: toIso(r.end_time)! }));
  }

  async createHold(nb: NewBooking) {
    await this.ensure();
    await this.expireHolds();
    try {
      const rows = (await this.sql`
        INSERT INTO bookings (id, service_id, start_time, end_time, name, email, phone, child_age, concern,
                              timezone, amount_inr, status, hold_expires_at)
        VALUES (${nb.id}, ${nb.serviceId}, ${nb.startTime}, ${nb.endTime}, ${nb.name}, ${nb.email}, ${nb.phone},
                ${nb.childAge}, ${nb.concern}, ${nb.timezone}, ${nb.amountInr}, 'held', ${nb.holdExpiresAt})
        RETURNING *`) as Row[];
      return fromRow(rows[0]);
    } catch (e) {
      if ((e as { code?: string }).code === "23P01") throw new SlotTakenError(); // exclusion_violation
      throw e;
    }
  }

  async get(id: string) {
    await this.ensure();
    const rows = (await this.sql`SELECT * FROM bookings WHERE id = ${id}`) as Row[];
    return rows[0] ? fromRow(rows[0]) : null;
  }

  async getByOrderId(orderId: string) {
    await this.ensure();
    const rows = (await this.sql`SELECT * FROM bookings WHERE razorpay_order_id = ${orderId}`) as Row[];
    return rows[0] ? fromRow(rows[0]) : null;
  }

  private setClause(patch: Partial<Booking>, startIndex: number) {
    const sets: string[] = [];
    const vals: unknown[] = [];
    for (const [k, v] of Object.entries(patch)) {
      const col = COLUMNS[k];
      if (!col) continue;
      vals.push(v);
      sets.push(`${col} = $${startIndex + vals.length - 1}`);
    }
    return { sets, vals };
  }

  async update(id: string, patch: Partial<Booking>) {
    await this.ensure();
    const { sets, vals } = this.setClause(patch, 2);
    if (!sets.length) return;
    await this.sql.query(`UPDATE bookings SET ${sets.join(", ")} WHERE id = $1`, [id, ...vals]);
  }

  async transition(id: string, from: BookingStatus[], to: BookingStatus, patch: Partial<Booking> = {}) {
    await this.ensure();
    const { sets, vals } = this.setClause({ ...patch, status: to }, 3);
    const rows = (await this.sql.query(
      `UPDATE bookings SET ${sets.join(", ")} WHERE id = $1 AND status = ANY($2) RETURNING id`,
      [id, from, ...vals],
    )) as Row[];
    return rows.length > 0;
  }
}

const gs = globalThis as unknown as { __parmeStore?: Store };
export function getStore(): Store {
  if (!gs.__parmeStore) {
    const url = process.env.DATABASE_URL;
    gs.__parmeStore = url ? new PgStore(url) : new MemoryStore();
  }
  return gs.__parmeStore;
}

export const usingDatabase = () => Boolean(process.env.DATABASE_URL);
