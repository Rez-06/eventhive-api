import bcrypt from "bcrypt";
import { AppError } from "../../utils/AppError";
import * as authRepository from "./auth.repository";
import { SignupInput } from "./auth.schema";

const SALT_ROUNDS = 10;

export async function signup(input: SignupInput) {
  const existingUser = await authRepository.findUserByEmail(input.email);
  if (existingUser) {
    throw new AppError(409, "Email already registered");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    return await authRepository.createUser(
      input.name,
      input.email,
      passwordHash,
      input.role ?? "attendee"
    );
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
}