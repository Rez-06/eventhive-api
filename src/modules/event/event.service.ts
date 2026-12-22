import { CreateEventInput } from "./event.schema";
import * as eventRepository from "./event.repository";
import { AppError } from "../../utils/AppError";
export async function createEvent(input: CreateEventInput, organizerId: number) {
  return eventRepository.createEvent(input, organizerId);
}



export async function listEvents(search?: string) {
  return eventRepository.findAllEvents(search?.trim() || null);
}

export async function getEventById(id: number) {
  const row = await eventRepository.findEventWithOrganizer(id);
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  const { organizer_name, organizer_email, ...event } = row;

  return {
    ...event,
    organizer: {
      id: event.organizer_id,
      name: organizer_name,
      email: organizer_email,
    },
  };
}