import { Router } from "express";
import { validate } from "../../middleware/validate.middleware";
import * as authController from "./auth.controller";
import { signupSchema } from "./auth.schema";

const router = Router();

router.post("/signup", validate(signupSchema), authController.signup);

export default router;