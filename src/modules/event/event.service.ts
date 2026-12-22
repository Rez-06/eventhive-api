import { CreateEventInput } from "./event.schema";
import * as eventRepository from "./event.repository";
import { AppError } from "../../utils/AppError";
import { UpdateEventInput } from "./event.schema";
import { withTransaction } from "../../utils/transaction";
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

export async function updateEvent(
  eventId: number,
  userId: number,
  input: UpdateEventInput
) {
  return withTransaction(async (client) => {
    const event = await eventRepository.findEventByIdForUpdate(eventId, client);
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only update your own events");
    }

    const changes: eventRepository.EventChanges = { ...input };

    if (input.total_seats !== undefined) {
      const sold = await eventRepository.countConfirmedTickets(eventId, client);
      const availableSeats = input.total_seats - sold;
      if (availableSeats < 0) {
        throw new AppError(
          400,
          "Total seats cannot be lower than tickets already sold"
        );
      }
      changes.available_seats = availableSeats;
    }

    return eventRepository.updateEvent(eventId, changes, client);
  });
}

export async function deleteEvent(eventId: number, userId: number) {
  await withTransaction(async (client) => {
    const event = await eventRepository.findEventByIdForUpdate(eventId, client);
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only delete your own events");
    }
    if (await eventRepository.hasConfirmedBookings(eventId, client)) {
      throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }
    await eventRepository.deleteEvent(eventId, client);
  });
}