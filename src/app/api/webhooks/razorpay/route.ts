import { BookingError, finalizeBooking } from "@/lib/booking";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { getStore } from "@/lib/store";

// Backup path: if the parent closes the tab right after paying, Razorpay's webhook still books and captures.
// Orders use manual capture, so the event that matters is payment.authorized.
// Configure in Razorpay Dashboard → Webhooks with event: payment.authorized.
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature"))) {
    return Response.json({ error: "invalid signature" }, { status: 401 });
  }
  const event = JSON.parse(raw) as {
    event: string;
    payload: { payment?: { entity: { id: string; order_id: string } } };
  };
  if (event.event === "payment.authorized") {
    const payment = event.payload.payment?.entity;
    if (payment?.order_id) {
      const booking = await getStore().getByOrderId(payment.order_id);
      try {
        if (booking) await finalizeBooking(booking.id, payment.id);
      } catch (e) {
        // A non-2xx makes Razorpay retry the webhook later (e.g. after a deploy that knows this session type).
        if (e instanceof BookingError) return Response.json({ error: e.message }, { status: e.status });
        throw e;
      }
    }
  }
  return Response.json({ ok: true });
}
