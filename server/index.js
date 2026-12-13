import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
export async function start(uri) {
  const client = await MongoClient.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
  const app = await createApp(client.db());
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () =>
    console.log("Open http://localhost:" + port),
  );
  return async () => {
    server.close();
    await client.close();
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await start(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bardrop");
  } catch (err) {
    console.error("Check MongoDB and MONGODB_URI.", err.message);
    process.exit(1);
  }
}
