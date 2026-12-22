import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/transaction";
import * as eventRepository from "../event/event.repository";
import * as bookingRepository from "./booking.repository";
import { CreateBookingInput } from "./booking.schema";

function hasEventStarted(eventDate: Date): boolean {
  return eventDate.getTime() <= Date.now();
}

export async function createBooking(userId: number, input: CreateBookingInput) {
  return withTransaction(async (client) => {
    const event = await eventRepository.findEventByIdForUpdate(
      input.event_id,
      client
    );
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }
    if (hasEventStarted(event.date)) {
      throw new AppError(400, "This event has already passed");
    }
    if (event.available_seats < input.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const booking = await bookingRepository.createBooking(
      event.id,
      userId,
      input.tickets_booked,
      event.price,
      client
    );
    await eventRepository.changeAvailableSeats(
      event.id,
      -input.tickets_booked,
      client
    );

    return booking;
  });
}