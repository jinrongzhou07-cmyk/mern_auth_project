import jwt from "jsonwebtoken";
import type { Types } from "mongoose";

export const createSecretToken = (id: string | Types.ObjectId): string => jwt.sign(
  { id },
  process.env.TOKEN_KEY as string,
  { expiresIn: "1d" }
);
