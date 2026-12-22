import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import * as eventController from "./event.controller";
import { createEventSchema } from "./event.schema";
import { listEventsQuerySchema } from "./event.schema";
import { idParamSchema } from "../../utils/idParam.schema";
import { updateEventSchema } from "./event.schema";
const router = Router();


router.post(
  "/",
  authenticate,
  authorize("organizer"),
  validate(createEventSchema),
  eventController.createEvent
);

router.get(
  "/",
  validate(listEventsQuerySchema, "query"),
  eventController.listEvents
);
router.get(
  "/:id",
  validate(idParamSchema, "params"),
  eventController.getEvent
);

router.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate(idParamSchema, "params"),
  validate(updateEventSchema),
  eventController.updateEvent
);

router.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate(idParamSchema, "params"),
  eventController.deleteEvent
);

export default router;

