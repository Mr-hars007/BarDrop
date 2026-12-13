import { MongoMemoryServer } from "mongodb-memory-server-core";
import { start } from "./index.js";
const db = await MongoMemoryServer.create({
  instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
  binary: { version: "7.0.24" },
});
console.log("Temporary MongoDB. Data clears on exit.");
const stop = await start(db.getUri("bardrop"));
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, async () => {
    await stop();
    await db.stop();
  });
