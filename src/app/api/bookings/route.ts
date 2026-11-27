import { z } from "zod";
import { BookingError, createHold, HOLD_MINUTES } from "@/lib/booking";
import { SlotTakenError } from "@/lib/store";

const schema = z.object({
  serviceId: z.string().min(1),
  startTime: z.iso.datetime(),
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.email("Please enter a valid email").max(200),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{8,20}$/, "Please enter a valid phone number"),
  childAge: z.string().trim().max(40).default(""),
  concern: z.string().trim().max(1500).default(""),
  timezone: z.string().max(64).default("Asia/Kolkata"),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
  }
  try {
    const { booking, order } = await createHold(parsed.data);
    return Response.json({
      bookingId: booking.id,
      status: booking.status,
      holdMinutes: HOLD_MINUTES,
      holdExpiresAt: booking.holdExpiresAt,
      order: order && {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID ?? null, // null = demo mode
      },
    });
  } catch (e) {
    if (e instanceof SlotTakenError) return Response.json({ error: e.message }, { status: 409 });
    if (e instanceof BookingError) return Response.json({ error: e.message }, { status: e.status });
    console.error("[bookings]", e);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
