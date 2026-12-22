import { CreateEventInput } from "./event.schema";
import * as eventRepository from "./event.repository";

export async function createEvent(input: CreateEventInput, organizerId: number) {
  return eventRepository.createEvent(input, organizerId);
}