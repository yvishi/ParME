import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const razorpayEnabled = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export type Order = { id: string; amount: number; currency: string };

/**
 * Payments are authorized first and only captured once the calendar booking succeeds.
 * Anything left uncaptured after this many minutes is refunded by Razorpay automatically (min 12, max 7200).
 */
export const MANUAL_CAPTURE_EXPIRY_MINUTES = 60;

async function razorpay<T>(path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay ${res.status} on ${path}: ${(await res.text()).slice(0, 300)}`);
  return res.json() as Promise<T>;
}

export async function createOrder(amountInr: number, receipt: string, notes: Record<string, string>): Promise<Order> {
  if (!razorpayEnabled()) return { id: `demo_order_${receipt}`, amount: amountInr * 100, currency: "INR" };
  return razorpay<Order>("/orders", {
    amount: amountInr * 100,
    currency: "INR",
    receipt: receipt.slice(0, 40),
    notes,
    // Overrides the Dashboard capture setting for this order only.
    payment: {
      capture: "manual",
      capture_options: { manual_expiry_period: MANUAL_CAPTURE_EXPIRY_MINUTES, refund_speed: "normal" },
    },
  });
}

/**
 * Takes the money for an authorized payment. Safe to call twice: a payment that is already captured counts as success.
 */
export async function capturePayment(paymentId: string, amountInr: number): Promise<void> {
  if (!razorpayEnabled()) return;
  try {
    await razorpay(`/payments/${paymentId}/capture`, { amount: amountInr * 100, currency: "INR" });
  } catch (e) {
    const p = await razorpay<{ status: string }>(`/payments/${paymentId}`).catch(() => null);
    if (p?.status === "captured") return;
    throw e;
  }
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Verifies the signature Razorpay Checkout returns to the browser after a successful payment. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  if (!razorpayEnabled()) return orderId.startsWith("demo_order_") && signature === "demo";
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Verifies a webhook body against the X-Razorpay-Signature header. */
export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
