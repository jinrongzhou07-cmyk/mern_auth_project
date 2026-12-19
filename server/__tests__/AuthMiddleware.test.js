jest.mock("jsonwebtoken");
jest.mock("../Models/UserModel", () => ({ findById: jest.fn() }));

const jwt = require("jsonwebtoken");
const User = require("../Models/UserModel");
const { userVerification } = require("../Middlewares/AuthMiddleware");

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("userVerification middleware", () => {
  let next;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.TOKEN_KEY = "test-secret";
    next = jest.fn();
  });

  it("returns 401 when no token cookie is present", async () => {
    const res = mockRes();
    await userVerification({ cookies: {} }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: false, message: "Not authenticated." });
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when req.cookies is undefined", async () => {
    const res = mockRes();
    await userVerification({}, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when the token is invalid or expired", async () => {
    jwt.verify.mockImplementation(() => {
      throw new Error("jwt expired");
    });
    const res = mockRes();
    await userVerification({ cookies: { token: "bad" } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: false, message: "Invalid or expired session." });
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when the user no longer exists", async () => {
    jwt.verify.mockReturnValue({ id: "u1" });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
    const res = mockRes();
    await userVerification({ cookies: { token: "good" } }, res, next);

    expect(jwt.verify).toHaveBeenCalledWith("good", "test-secret");
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: false, message: "User no longer exists." });
    expect(next).not.toHaveBeenCalled();
  });

  it("attaches the user to req and calls next() for a valid token", async () => {
    const user = { username: "alice", email: "alice@example.com" };
    jwt.verify.mockReturnValue({ id: "u1" });
    const select = jest.fn().mockResolvedValue(user);
    User.findById.mockReturnValue({ select });
    const req = { cookies: { token: "good" } };
    const res = mockRes();
    await userVerification(req, res, next);

    expect(User.findById).toHaveBeenCalledWith("u1");
    expect(select).toHaveBeenCalledWith("username email");
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("returns 401 when the database lookup throws", async () => {
    jwt.verify.mockReturnValue({ id: "u1" });
    User.findById.mockReturnValue({ select: jest.fn().mockRejectedValue(new Error("db down")) });
    const res = mockRes();
    await userVerification({ cookies: { token: "good" } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
