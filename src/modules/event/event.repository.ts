import { pool } from "../../config/db";
import { CreateEventInput } from "./event.schema";
import { EventRecord } from "./event.types";
import { PoolClient } from "pg";
import { UpdateEventInput } from "./event.schema";

export async function createEvent(
  input: CreateEventInput,
  organizerId: number
): Promise<EventRecord> {
  const result = await pool.query<EventRecord>(
    `INSERT INTO events
       (title, description, category, date, location,
        total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId,
    ]
  );
  return result.rows[0];
}

interface EventWithOrganizerRow extends EventRecord {
  organizer_name: string;
  organizer_email: string;
}

export async function findAllEvents(search: string | null): Promise<EventRecord[]> {
  const pattern = search ? `%${search.replace(/[\\%_]/g, "\\$&")}%` : null;

  const result = await pool.query<EventRecord>(
    `SELECT * FROM events
     WHERE $1::text IS NULL OR title ILIKE $1 OR description ILIKE $1
     ORDER BY created_at DESC, id DESC`,
    [pattern]
  );
  return result.rows;
}

export async function findEventWithOrganizer(id: number) {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

export type EventChanges = UpdateEventInput & { available_seats?: number };

const UPDATABLE_COLUMNS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
  "available_seats",
] as const;

export async function findEventByIdForUpdate(
  id: number,
  client: PoolClient
): Promise<EventRecord | null> {
  const result = await client.query<EventRecord>(
    "SELECT * FROM events WHERE id = $1 FOR UPDATE",
    [id]
  );
  return result.rows[0] ?? null;
}

export async function countConfirmedTickets(
  eventId: number,
  client: PoolClient
): Promise<number> {
  const result = await client.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );
  return result.rows[0].sold;
}

export async function updateEvent(
  id: number,
  changes: EventChanges,
  client: PoolClient
): Promise<EventRecord> {
  const columns = UPDATABLE_COLUMNS.filter((column) => changes[column] !== undefined);
  const assignments = columns.map((column, index) => `${column} = $${index + 1}`);
  const values = columns.map((column) => changes[column]);

  const result = await client.query<EventRecord>(
    `UPDATE events
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $${columns.length + 1}
     RETURNING *`,
    [...values, id]
  );
  return result.rows[0];
}

export async function hasConfirmedBookings(
  eventId: number,
  client: PoolClient
): Promise<boolean> {
  const result = await client.query<{ has_confirmed: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed'
     ) AS has_confirmed`,
    [eventId]
  );
  return result.rows[0].has_confirmed;
}

export async function deleteEvent(id: number, client: PoolClient): Promise<void> {
  await client.query("DELETE FROM events WHERE id = $1", [id]);
}

export async function changeAvailableSeats(
  eventId: number,
  change: number,
  client: PoolClient
): Promise<void> {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats + $1, updated_at = NOW()
     WHERE id = $2`,
    [change, eventId]
  );
}