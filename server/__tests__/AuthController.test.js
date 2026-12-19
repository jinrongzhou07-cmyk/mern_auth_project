jest.mock("bcrypt");
jest.mock("../Utils/SecretToken", () => ({ createSecretToken: jest.fn(() => "signed-token") }));
jest.mock("../Models/UserModel", () => ({ findOne: jest.fn(), create: jest.fn() }));

const bcrypt = require("bcrypt");
const User = require("../Models/UserModel");
const { Signup, Login, Logout } = require("../Controllers/AuthController");

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

describe("Signup", () => {
  const body = { username: " alice ", email: " Alice@Example.COM ", password: "password123" };

  it.each([
    [{ email: "a@b.com", password: "password123" }],
    [{ username: "a", password: "password123" }],
    [{ username: "a", email: "a@b.com" }],
  ])("returns 400 when a required field is missing (%j)", async (partial) => {
    const res = mockRes();
    await Signup({ body: partial }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("returns 400 when the password is shorter than 8 characters", async () => {
    const res = mockRes();
    await Signup({ body: { ...body, password: "short" } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: "Password must be at least 8 characters." });
  });

  it("returns 409 when the email is already registered", async () => {
    User.findOne.mockResolvedValue({ _id: "existing" });
    const res = mockRes();
    await Signup({ body }, res);

    expect(User.findOne).toHaveBeenCalledWith({ email: "alice@example.com" });
    expect(res.status).toHaveBeenCalledWith(409);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("creates the user with a hashed password, sets the cookie and returns 201", async () => {
    User.findOne.mockResolvedValue(null);
    bcrypt.hash.mockResolvedValue("hashed-pw");
    User.create.mockResolvedValue({ _id: "u1", username: "alice", email: "alice@example.com" });
    const res = mockRes();
    await Signup({ body }, res);

    expect(bcrypt.hash).toHaveBeenCalledWith("password123", 12);
    expect(User.create).toHaveBeenCalledWith({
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
    User.findOne.mockRejectedValue(new Error("db down"));
    const res = mockRes();
    await Signup({ body }, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("Login", () => {
  const body = { email: " Alice@Example.COM ", password: "password123" };

  it("returns 400 when email or password is missing", async () => {
    const res = mockRes();
    await Login({ body: { email: "a@b.com" } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("returns 401 when the user does not exist", async () => {
    User.findOne.mockResolvedValue(null);
    const res = mockRes();
    await Login({ body }, res);

    expect(User.findOne).toHaveBeenCalledWith({ email: "alice@example.com" });
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it("returns 401 when the password is wrong", async () => {
    User.findOne.mockResolvedValue({ _id: "u1", password: "hashed-pw" });
    bcrypt.compare.mockResolvedValue(false);
    const res = mockRes();
    await Login({ body }, res);

    expect(bcrypt.compare).toHaveBeenCalledWith("password123", "hashed-pw");
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it("sets the cookie and returns 200 on valid credentials", async () => {
    User.findOne.mockResolvedValue({ _id: "u1", username: "alice", email: "alice@example.com", password: "hashed-pw" });
    bcrypt.compare.mockResolvedValue(true);
    const res = mockRes();
    await Login({ body }, res);

    expect(res.cookie).toHaveBeenCalledWith("token", "signed-token", expect.objectContaining({ httpOnly: true }));
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].user).toEqual({ username: "alice", email: "alice@example.com" });
  });

  it("returns 500 when the database throws", async () => {
    User.findOne.mockRejectedValue(new Error("db down"));
    const res = mockRes();
    await Login({ body }, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("Logout", () => {
  it("clears the token cookie and returns success", () => {
    const res = mockRes();
    Logout({}, res);

    expect(res.clearCookie).toHaveBeenCalledWith("token", expect.objectContaining({ httpOnly: true, path: "/" }));
    expect(res.json).toHaveBeenCalledWith({ success: true, message: "Logged out successfully." });
  });
});
