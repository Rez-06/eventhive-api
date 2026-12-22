import { PoolClient } from "pg";
import { BookingRecord } from "./booking.types";

import { pool } from "../../config/db";
import { BookingListRow} from "./booking.types";

export async function findBookingsByAttendee(
  attendeeId: number
): Promise<BookingListRow[]> {
  const result = await pool.query<BookingListRow>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId]
  );
  return result.rows;
}

export async function findBookingById(
  id: number,
  client: PoolClient
): Promise<BookingRecord | null> {
  const result = await client.query<BookingRecord>(
    "SELECT * FROM bookings WHERE id = $1",
    [id]
  );
  return result.rows[0] ?? null;
}

export async function markBookingCancelled(
  id: number,
  client: PoolClient
): Promise<BookingRecord | null> {
  const result = await client.query<BookingRecord>(
    `UPDATE bookings
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 AND status = 'confirmed'
     RETURNING *`,
    [id]
  );
  return result.rows[0] ?? null;
}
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