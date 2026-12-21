import { Request, Response } from "express";
import * as authService from "./auth.service";

export async function signup(req: Request, res: Response) {
  const user = await authService.signup(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
}