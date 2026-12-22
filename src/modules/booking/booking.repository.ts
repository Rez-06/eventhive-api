import { PoolClient } from "pg";
import { BookingRecord } from "./booking.types";

export async function createBooking(
  eventId: number,
  attendeeId: number,
  ticketsBooked: number,
  unitPrice: string,
  client: PoolClient
): Promise<BookingRecord> {
  const result = await client.query<BookingRecord>(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
     VALUES ($1, $2, $3, $4::numeric * $3::int)
     RETURNING *`,
    [eventId, attendeeId, ticketsBooked, unitPrice]
  );
  return result.rows[0];
}