import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { Role } from "../modules/auth/auth.types";

export interface TokenPayload {
  id: number;
  role: Role;
}

export function signToken(payload: TokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  if (typeof decoded === "string") {
    throw new Error("Unexpected token payload");
  }
  return { id: decoded.id, role: decoded.role };
}