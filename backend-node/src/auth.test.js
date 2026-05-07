import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { signToken } from "./auth.js";
import { config } from "./config.js";

test("signToken creates JWT with user subject", () => {
  const token = signToken({ _id: "507f1f77bcf86cd799439011", email: "demo@example.com" });
  const decoded = jwt.verify(token, config.jwtSecret);
  assert.equal(decoded.email, "demo@example.com");
  assert.equal(decoded.sub, "507f1f77bcf86cd799439011");
});
