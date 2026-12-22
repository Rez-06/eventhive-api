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

export async function listEvents(req: Request, res: Response) {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const events = await eventService.listEvents(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
}

export async function getEvent(req: Request, res: Response) {
  const event = await eventService.getEventById(Number(req.params.id));
  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
}

export async function updateEvent(req: Request, res: Response) {
  const event = await eventService.updateEvent(
    Number(req.params.id),
    req.user!.id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
}

export async function deleteEvent(req: Request, res: Response) {
  await eventService.deleteEvent(Number(req.params.id), req.user!.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
}