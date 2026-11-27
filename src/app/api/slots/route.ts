import { BookingError, getSlots } from "@/lib/booking";

export async function GET(request: Request) {
  const serviceId = new URL(request.url).searchParams.get("service") ?? "";
  try {
    const slots = await getSlots(serviceId);
    return Response.json({ slots }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof BookingError) return Response.json({ error: e.message }, { status: e.status });
    console.error("[slots]", e);
    return Response.json({ error: "Could not load availability. Please try again." }, { status: 502 });
  }
}
