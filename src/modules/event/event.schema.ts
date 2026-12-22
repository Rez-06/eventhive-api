import { z } from "zod";

const dateField = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Date must be a valid date")
  .transform((value) => new Date(value));
export const listEventsQuerySchema = z.object({
  search: z.string().optional(),
});
export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required").max(100),
  date: dateField,
  location: z.string().trim().min(1, "Location is required").max(255),
  total_seats: z
    .number()
    .int()
    .positive("Total seats must be greater than 0")
    .max(2147483647),
  price: z.number().min(0, "Price must be 0 or greater").max(99999999.99),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, "At least one field is required");

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export type CreateEventInput = z.infer<typeof createEventSchema>;