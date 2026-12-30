import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import User from "../Models/UserModel";

export interface AuthUser {
  username: string;
  email: string;
}

// Lets route handlers after this middleware read req.user with a proper type.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const userVerification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token: string | undefined = req.cookies?.token;
    if (!token) return res.status(401).json({ status: false, message: "Not authenticated." });
    const payload = jwt.verify(token, process.env.TOKEN_KEY as string) as JwtPayload;
    const user = await User.findById(payload.id).select("username email");
    if (!user) return res.status(401).json({ status: false, message: "User no longer exists." });
    req.user = user;
    next();
  } catch (_error) {
    return res.status(401).json({ status: false, message: "Invalid or expired session." });
  }
};
