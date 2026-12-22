import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import * as bookingController from "./booking.controller";
import { createBookingSchema } from "./booking.schema";
import { idParamSchema } from "../../utils/idParam.schema";
const router = Router();

router.post(
  "/",
  authenticate,
  validate(createBookingSchema),
  bookingController.createBooking
);

router.get("/", authenticate, bookingController.listBookings);

router.patch(
  "/:id/cancel",
  authenticate,
  validate(idParamSchema, "params"),
  bookingController.cancelBooking
);

export default router;