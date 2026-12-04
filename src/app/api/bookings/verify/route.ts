import { z } from "zod";
import { BookingError, finalizeBooking } from "@/lib/booking";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { getStore } from "@/lib/store";

const schema = z.object({
  bookingId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid payment details" }, { status: 400 });
  const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const booking = await getStore().get(bookingId);
  if (!booking || booking.razorpayOrderId !== razorpay_order_id) {
    return Response.json({ error: "Booking not found" }, { status: 404 });
  }
  if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    return Response.json({ error: "Payment could not be verified" }, { status: 400 });
  }
  try {
    const done = await finalizeBooking(bookingId, razorpay_payment_id);
    return Response.json({ bookingId: done.id, status: done.status });
  } catch (e) {
    if (e instanceof BookingError) return Response.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
