import { Request, Response } from "express";
import * as bookingService from "./booking.service";

export async function createBooking(req: Request, res: Response) {
  const booking = await bookingService.createBooking(req.user!.id, req.body);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
}

export async function listBookings(req: Request, res: Response) {
  const bookings = await bookingService.listUserBookings(req.user!.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
}

export async function cancelBooking(req: Request, res: Response) {
  const booking = await bookingService.cancelBooking(
    Number(req.params.id),
    req.user!.id
  );
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
}