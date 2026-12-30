import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../Models/UserModel";
import { userVerification } from "../Middlewares/AuthMiddleware";

jest.mock("jsonwebtoken");
jest.mock("../Models/UserModel", () => ({ __esModule: true, default: { findById: jest.fn() } }));

const mockedJwt = jwt as unknown as { verify: jest.Mock };
const mockedUser = User as unknown as { findById: jest.Mock };

type MockRes = { status: jest.Mock; json: jest.Mock };

const mockRes = (): MockRes => {
  const res = {} as MockRes;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// The middleware only touches a few fields, so plain objects stand in for Express's req/res.
const run = (req: object, res: MockRes, next: jest.Mock) =>
  userVerification(req as Request, res as unknown as Response, next as NextFunction);

describe("userVerification middleware", () => {
  let next: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.TOKEN_KEY = "test-secret";
    next = jest.fn();
  });

  it("returns 401 when no token cookie is present", async () => {
    const res = mockRes();
    await run({ cookies: {} }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: false, message: "Not authenticated." });
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when req.cookies is undefined", async () => {
    const res = mockRes();
    await run({}, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when the token is invalid or expired", async () => {
    mockedJwt.verify.mockImplementation(() => {
      throw new Error("jwt expired");
    });
    const res = mockRes();
    await run({ cookies: { token: "bad" } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: false, message: "Invalid or expired session." });
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when the user no longer exists", async () => {
    mockedJwt.verify.mockReturnValue({ id: "u1" });
    mockedUser.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
    const res = mockRes();
    await run({ cookies: { token: "good" } }, res, next);

    expect(mockedJwt.verify).toHaveBeenCalledWith("good", "test-secret");
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: false, message: "User no longer exists." });
    expect(next).not.toHaveBeenCalled();
  });

  it("attaches the user to req and calls next() for a valid token", async () => {
    const user = { username: "alice", email: "alice@example.com" };
    mockedJwt.verify.mockReturnValue({ id: "u1" });
    const select = jest.fn().mockResolvedValue(user);
    mockedUser.findById.mockReturnValue({ select });
    const req: { cookies: { token: string }; user?: unknown } = { cookies: { token: "good" } };
    const res = mockRes();
    await run(req, res, next);

    expect(mockedUser.findById).toHaveBeenCalledWith("u1");
    expect(select).toHaveBeenCalledWith("username email");
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("returns 401 when the database lookup throws", async () => {
    mockedJwt.verify.mockReturnValue({ id: "u1" });
    mockedUser.findById.mockReturnValue({ select: jest.fn().mockRejectedValue(new Error("db down")) });
    const res = mockRes();
    await run({ cookies: { token: "good" } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
