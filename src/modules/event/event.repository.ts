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