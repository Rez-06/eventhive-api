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