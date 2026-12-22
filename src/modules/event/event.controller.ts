import { Request, Response } from "express";
import * as eventService from "./event.service";

export async function createEvent(req: Request, res: Response) {
  const event = await eventService.createEvent(req.body, req.user!.id);
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
}