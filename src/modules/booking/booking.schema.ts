import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z
    .number()
    .int()
    .positive("Event id must be a positive integer")
    .max(2147483647),
  tickets_booked: z
    .number()
    .int()
    .positive("Tickets booked must be at least 1")
    .max(2147483647),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;