import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import User from "../Models/UserModel";
import { Signup, Login, Logout } from "../Controllers/AuthController";

jest.mock("bcrypt");
jest.mock("../Utils/SecretToken", () => ({ createSecretToken: jest.fn(() => "signed-token") }));
jest.mock("../Models/UserModel", () => ({ __esModule: true, default: { findOne: jest.fn(), create: jest.fn() } }));

const mockedBcrypt = bcrypt as unknown as { hash: jest.Mock; compare: jest.Mock };
const mockedUser = User as unknown as { findOne: jest.Mock; create: jest.Mock };

type MockRes = { status: jest.Mock; json: jest.Mock; cookie: jest.Mock; clearCookie: jest.Mock };

const mockRes = (): MockRes => {
  const res = {} as MockRes;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  return res;
};

// Controllers only read req.body, so plain objects stand in for Express's req/res.
const asReq = (req: object) => req as Request;
const asRes = (res: MockRes) => res as unknown as Response;

let consoleError: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  consoleError.mockRestore();
});

describe("Signup", () => {
  const body = { username: " alice ", email: " Alice@Example.COM ", password: "password123" };

  it.each([
    [{ email: "a@b.com", password: "password123" }],
    [{ username: "a", password: "password123" }],
    [{ username: "a", email: "a@b.com" }],
  ])("returns 400 when a required field is missing (%j)", async (partial) => {
    const res = mockRes();
    await Signup(asReq({ body: partial }), asRes(res));

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockedUser.create).not.toHaveBeenCalled();
  });

  it("returns 400 when the password is shorter than 8 characters", async () => {
    const res = mockRes();
    await Signup(asReq({ body: { ...body, password: "short" } }), asRes(res));

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: "Password must be at least 8 characters." });
  });

  it("returns 409 when the email is already registered", async () => {
    mockedUser.findOne.mockResolvedValue({ _id: "existing" });
    const res = mockRes();
    await Signup(asReq({ body }), asRes(res));

    expect(mockedUser.findOne).toHaveBeenCalledWith({ email: "alice@example.com" });
    expect(res.status).toHaveBeenCalledWith(409);
    expect(mockedUser.create).not.toHaveBeenCalled();
  });

  it("creates the user with a hashed password, sets the cookie and returns 201", async () => {
    mockedUser.findOne.mockResolvedValue(null);
    mockedBcrypt.hash.mockResolvedValue("hashed-pw");
    mockedUser.create.mockResolvedValue({ _id: "u1", username: "alice", email: "alice@example.com" });
    const res = mockRes();
    await Signup(asReq({ body }), asRes(res));

    expect(mockedBcrypt.hash).toHaveBeenCalledWith("password123", 12);
    expect(mockedUser.create).toHaveBeenCalledWith({
      username: "alice",
      email: "alice@example.com",
      password: "hashed-pw",
    });
    expect(res.cookie).toHaveBeenCalledWith(
      "token",
      "signed-token",
      expect.objectContaining({ httpOnly: true, sameSite: "lax" })
    );
    expect(res.status).toHaveBeenCalledWith(201);
    const payload = res.json.mock.calls[0][0];
    expect(payload.success).toBe(true);
    expect(payload.user).toEqual({ username: "alice", email: "alice@example.com" });
    expect(JSON.stringify(payload)).not.toContain("hashed-pw");
  });

  it("returns 500 when the database throws", async () => {
    mockedUser.findOne.mockRejectedValue(new Error("db down"));
    const res = mockRes();
    await Signup(asReq({ body }), asRes(res));

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("Login", () => {
  const body = { email: " Alice@Example.COM ", password: "password123" };

  it("returns 400 when email or password is missing", async () => {
    const res = mockRes();
    await Login(asReq({ body: { email: "a@b.com" } }), asRes(res));

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("returns 401 when the user does not exist", async () => {
    mockedUser.findOne.mockResolvedValue(null);
    const res = mockRes();
    await Login(asReq({ body }), asRes(res));

    expect(mockedUser.findOne).toHaveBeenCalledWith({ email: "alice@example.com" });
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it("returns 401 when the password is wrong", async () => {
    mockedUser.findOne.mockResolvedValue({ _id: "u1", password: "hashed-pw" });
    mockedBcrypt.compare.mockResolvedValue(false);
    const res = mockRes();
    await Login(asReq({ body }), asRes(res));

    expect(mockedBcrypt.compare).toHaveBeenCalledWith("password123", "hashed-pw");
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it("sets the cookie and returns 200 on valid credentials", async () => {
    mockedUser.findOne.mockResolvedValue({ _id: "u1", username: "alice", email: "alice@example.com", password: "hashed-pw" });
    mockedBcrypt.compare.mockResolvedValue(true);
    const res = mockRes();
    await Login(asReq({ body }), asRes(res));

    expect(res.cookie).toHaveBeenCalledWith("token", "signed-token", expect.objectContaining({ httpOnly: true }));
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].user).toEqual({ username: "alice", email: "alice@example.com" });
  });

  it("returns 500 when the database throws", async () => {
    mockedUser.findOne.mockRejectedValue(new Error("db down"));
    const res = mockRes();
    await Login(asReq({ body }), asRes(res));

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("Logout", () => {
  it("clears the token cookie and returns success", () => {
    const res = mockRes();
    Logout(asReq({}), asRes(res));

    expect(res.clearCookie).toHaveBeenCalledWith("token", expect.objectContaining({ httpOnly: true, path: "/" }));
    expect(res.json).toHaveBeenCalledWith({ success: true, message: "Logged out successfully." });
  });
});
