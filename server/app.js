import { speechAssets } from "./speech.js";
import { wordsApi } from "./words.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { handle, validRound } from "../rules.js";
const derive = promisify(scrypt);
const digest = (t) => createHash("sha256").update(t).digest("hex");
export async function createApp(db) {
  const users = db.collection("users"),
    sessions = db.collection("sessions"),
    rounds = db.collection("rounds");
  await users.createIndex({ key: 1 }, { unique: true });
  await sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  await rounds.createIndex({ user: 1, date: -1 });
  const app = express();
  app.use(
    helmet({
      strictTransportSecurity:
        process.env.NODE_ENV === "production" ? undefined : false,
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: null,
          scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
          workerSrc: ["'self'"],
        },
      },
    }),
  );
  speechAssets(app);
  app.use(express.json({ limit: "8kb" }));
  const api = express.Router();
  app.use("/api", api);
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method === "POST" &&
      ((!req.is("application/json") &&
        !(req.path === "/words" && req.is("text/csv"))) ||
        req.get("Sec-Fetch-Site") === "cross-site")
    )
      return res.status(400).json({ error: "Use a same-site JSON request." });
    next();
  });
  api.post(
    ["/register", "/login"],
    rateLimit({
      windowMs: 60000,
      limit: 20,
      message: { error: "Wait one minute and try again." },
    }),
    async (req, res) => {
      const { name, password } = req.body ?? {};
      if (
        typeof name !== "string" ||
        !handle.test(name) ||
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 128
      )
        return res.status(400).json({
          error:
            "Use 3–18 letters, digits or underscores and an 8–128 character password.",
        });
      const key = name.toLowerCase();
      let user = await users.findOne({ key });
      const salt = user?.salt ?? randomBytes(16).toString("hex");
      const hash = await derive(password, salt, 64);
      if (req.path === "/register") {
        if (user)
          return res.status(409).json({ error: "This stage name is taken." });
        user = { name, key, salt, hash: hash.toString("hex") };
        await users.insertOne(user);
      } else if (!user || !timingSafeEqual(hash, Buffer.from(user.hash, "hex")))
        return res
          .status(401)
          .json({ error: "Check your stage name and password." });
      const token = randomBytes(32).toString("hex"),
        maxAge = 86400000;
      await sessions.insertOne({
        _id: digest(token),
        user: key,
        name: user.name,
        expires: new Date(Date.now() + maxAge),
      });
      res
        .cookie("session", token, {
          maxAge,
          httpOnly: true,
          sameSite: "strict",
          secure: process.env.NODE_ENV === "production",
        })
        .json({ name: user.name });
    },
  );
  api.use(async (req, res, next) => {
    const token = req.headers.cookie?.match(
      /(?:^|; *)session=([a-f0-9]{64})/,
    )?.[1];
    const session =
      token &&
      (await sessions.findOne({
        _id: digest(token),
        expires: { $gt: new Date() },
      }));
    if (!session) return res.status(401).json({ error: "Log in to continue." });
    req.session = session;
    next();
  });
  wordsApi(api, db);
  api.get("/me", (req, res) => res.json({ name: req.session.name }));
  api.post("/logout", async (req, res) => {
    await sessions.deleteOne({ _id: req.session._id });
    res.clearCookie("session").json({ ok: true });
  });
  api.get("/rounds", async (req, res) =>
    res.json(
      await rounds
        .find({ user: req.session.user }, { projection: { user: 0 } })
        .sort({ date: -1 })
        .limit(20)
        .toArray(),
    ),
  );
  api.post("/rounds", async (req, res) => {
    if (!req.body || !validRound(req.body))
      return res.status(400).json({ error: "Invalid round or score." });
    const {
      mode,
      beat,
      unit,
      length,
      scores,
      difficulty = "medium",
      pattern = "pairs",
    } = req.body;
    await rounds.insertOne({
      user: req.session.user,
      ...(req.body.points
        ? { points: req.body.points, combos: req.body.combos }
        : {}),
      date: new Date(),
      mode,
      beat,
      unit,
      length,
      scores,
      difficulty,
      pattern,
    });
    res.status(201).json({ ok: true });
  });
  api.use((req, res) => res.status(404).json({ error: "Unknown endpoint." }));
  for (const extension of ["wasm", "mjs"]) {
    const file = "ort-wasm-simd-threaded." + extension;
    app.get("/runtime/" + file, (_req, res) =>
      res.sendFile(file, { root: "node_modules/onnxruntime-web/dist" }),
    );
  }
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    const status = err.code === 11000 ? 409 : err.status || 500;
    if (status >= 500) console.error(err.message);
    res.status(status).json({
      error:
        status === 409
          ? "Name taken."
          : status < 500
            ? "Invalid request."
            : "Service unavailable. Try again.",
    });
  });
  return app;
}
