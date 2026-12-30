import type { CookieOptions, Request, Response } from "express";
import bcrypt from "bcrypt";
import User from "../Models/UserModel";
import { createSecretToken } from "../Utils/SecretToken";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 24 * 60 * 60 * 1000,
  path: "/"
};

interface SignupBody {
  username?: string;
  email?: string;
  password?: string;
}

interface LoginBody {
  email?: string;
  password?: string;
}

export const Signup = async (req: Request<{}, unknown, SignupBody>, res: Response) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: "Username, email, and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    }
    const normalizedEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ success: false, message: "Email already registered." });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ username: username.trim(), email: normalizedEmail, password: hashedPassword });
    const token = createSecretToken(user._id);
    res.cookie("token", token, cookieOptions);
    return res.status(201).json({ success: true, message: "User registered successfully.", user: { username: user.username, email: user.email } });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({ success: false, message: "Unable to register user." });
  }
};

export const Login = async (req: Request<{}, unknown, LoginBody>, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required." });
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: "Incorrect email or password." });
    }
    const token = createSecretToken(user._id);
    res.cookie("token", token, cookieOptions);
    return res.status(200).json({ success: true, message: "User logged in successfully.", user: { username: user.username, email: user.email } });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Unable to log in." });
  }
};

export const Logout = (_req: Request, res: Response) => {
  res.clearCookie("token", { ...cookieOptions, maxAge: undefined });
  return res.json({ success: true, message: "Logged out successfully." });
};
