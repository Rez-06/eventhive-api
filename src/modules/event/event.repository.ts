import { pool } from "../../config/db";
import { CreateEventInput } from "./event.schema";
import { EventRecord } from "./event.types";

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