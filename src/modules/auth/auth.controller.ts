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

export async function login(req: Request, res: Response) {
  const result = await authService.login(req.body);
  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
}