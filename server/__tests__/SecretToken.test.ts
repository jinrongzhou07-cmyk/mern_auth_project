import jwt, { type JwtPayload } from "jsonwebtoken";
import { createSecretToken } from "../Utils/SecretToken";

describe("createSecretToken", () => {
  beforeEach(() => {
    process.env.TOKEN_KEY = "test-secret";
  });

  it("returns a JWT that contains the user id", () => {
    const token = createSecretToken("user-123");
    const payload = jwt.verify(token, "test-secret") as JwtPayload;

    expect(payload.id).toBe("user-123");
  });

  it("sets a 1 day expiry", () => {
    const payload = jwt.verify(createSecretToken("user-123"), "test-secret") as JwtPayload;

    expect(payload.exp! - payload.iat!).toBe(24 * 60 * 60);
  });

  it("cannot be verified with a different secret", () => {
    const token = createSecretToken("user-123");

    expect(() => jwt.verify(token, "wrong-secret")).toThrow();
  });
});
