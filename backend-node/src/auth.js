import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "./config.js";
import { User } from "./models.js";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email }, config.jwtSecret, { expiresIn: "7d" });
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

export function registerAuthRoutes(app) {
  app.post("/auth/register", async (req, res) => {
    try {
      const parsed = registerSchema.parse(req.body);
      const exists = await User.findOne({ email: parsed.email });
      if (exists) return res.status(409).json({ error: "Email already exists" });
      const passwordHash = await bcrypt.hash(parsed.password, 10);
      const user = await User.create({ name: parsed.name, email: parsed.email, passwordHash });
      const token = signToken(user);
      res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (error) {
      res.status(400).json({ error: error.message || "Invalid request" });
    }
  });

  app.post("/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.parse(req.body);
      const user = await User.findOne({ email: parsed.email });
      if (!user) return res.status(401).json({ error: "Invalid credentials" });
      const ok = await bcrypt.compare(parsed.password, user.passwordHash);
      if (!ok) return res.status(401).json({ error: "Invalid credentials" });
      const token = signToken(user);
      res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (error) {
      res.status(400).json({ error: error.message || "Invalid request" });
    }
  });

  app.get("/auth/me", authMiddleware, async (req, res) => {
    const user = await User.findById(req.user.id).select("name email");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user: { id: user._id, name: user.name, email: user.email } });
  });
}
