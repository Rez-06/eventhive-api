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

export async function listUserBookings(userId: number) {
  const rows = await bookingRepository.findBookingsByAttendee(userId);

  return rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
}

export async function cancelBooking(bookingId: number, userId: number) {
  return withTransaction(async (client) => {
    const booking = await bookingRepository.findBookingById(bookingId, client);
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own bookings");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const event = await eventRepository.findEventByIdForUpdate(
      booking.event_id,
      client
    );
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (hasEventStarted(event.date)) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    const cancelled = await bookingRepository.markBookingCancelled(
      bookingId,
      client
    );
    if (!cancelled) {
      throw new AppError(409, "Booking is already cancelled");
    }

    await eventRepository.changeAvailableSeats(
      event.id,
      cancelled.tickets_booked,
      client
    );

    return cancelled;
  });
}

