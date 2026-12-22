import { NextFunction, Request, Response } from "express";
import { Role } from "../modules/auth/auth.types";
import { AppError } from "../utils/AppError";
import { verifyToken } from "../utils/jwt";

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    next(new AppError(401, "Authentication token is missing"));
    return;
  }

  try {
    req.user = verifyToken(token);
  } catch {
    next(new AppError(401, "Invalid or expired token"));
    return;
  }

  next();
}

export function authorize(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      next(new AppError(403, "You do not have permission to perform this action"));
      return;
    }
    next();
  };
}