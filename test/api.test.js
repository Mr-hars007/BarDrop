import test from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient } from "mongodb";
import request from "supertest";
import { createApp } from "../server/app.js";
test("accounts, score storage, isolation and session invalidation", async (t) => {
  const mongo = await MongoMemoryServer.create({
    instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
    binary: { version: "7.0.24" },
  });
  t.after(() => mongo.stop());
  const client = await MongoClient.connect(mongo.getUri());
  const db = client.db("test");
  try {
    const app = await createApp(db),
      a = request.agent(app),
      b = request.agent(app);
    const login = { name: "Rapper", password: "only-for-tests" };
    await a.get("/api/rounds").expect(401);
    await a
      .post("/api/register")
      .send({ ...login, name: "!" })
      .expect(400);
    await a.post("/api/register").send(login).expect(200);
    assert.equal(
      (await db.collection("users").findOne({})).password,
      undefined,
    );
    await b
      .post("/api/register")
      .send({ ...login, name: "rapper" })
      .expect(409);
    await b
      .post("/api/login")
      .send({ ...login, password: "incorrect" })
      .expect(401);
    const csv = (body) =>
      a.post("/api/words").set("Content-Type", "text/csv").send(body);
    await csv("word,rhyme\ncat,cat\nmat,cat").expect(200);
    await csv("word\ninvalid word").expect(400);
    assert.equal((await a.get("/api/words").expect(200)).body.length, 2);
    const imported = await csv("word,rhyme\nCAT,hat\nrat,cat").expect(200);
    assert.equal(imported.body.added, 1);
    assert.equal(imported.body.items.length, 3);
    const r = { mode: "solo", unit: "lines", beat: 0, length: 4, scores: [3] };
    await a
      .post("/api/rounds")
      .send({ ...r, scores: [5] })
      .expect(400);
    await a
      .post("/api/rounds")
      .send({ ...r, user: "other" })
      .expect(201);
    assert.equal(
      await db.collection("rounds").countDocuments({ user: "rapper" }),
      1,
    );
    await a
      .post("/api/rounds")
      .send({ ...r, points: [9999], combos: [20] })
      .expect(400);
    await a
      .post("/api/rounds")
      .send({
        ...r,
        scores: [4],
        points: [37],
        combos: [5],
        lines: ["private"],
      })
      .expect(201);
    const stored = await db.collection("rounds").findOne({ points: 37 });
    assert.equal(stored.lines, undefined);
    assert.deepEqual(stored.combos, [5]);
    await b
      .post("/api/register")
      .send({ ...login, name: "Other" })
      .expect(200);
    await b.get("/api/words").expect(200, []);
    await b.get("/api/rounds").expect(200, []);
    await a.post("/api/logout").send({}).expect(200);
    await a.get("/api/me").expect(401);
    await a.post("/api/login").send(login).expect(200);
    assert.deepEqual(
      (await a.get("/api/rounds").expect(200)).body[0].scores,
      [4],
    );
  } finally {
    await client.close();
  }
});
