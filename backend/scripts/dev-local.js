// Runs the server with its own local database, for development on a computer
// without MongoDB. Data is kept in backend/.dev-db between runs.
const fs = require("fs");
const path = require("path");
const { MongoMemoryServer } = require("mongodb-memory-server");

(async () => {
  const dbPath = path.join(__dirname, "../.dev-db");
  fs.mkdirSync(dbPath, { recursive: true });
  const mongo = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: "wiredTiger", dbName: "biozone" } });
  process.env.mongodbURL = mongo.getUri("biozone");
  const mongoose = require("mongoose");
  await mongoose.connect(process.env.mongodbURL);
  if (await require("../seed")()) console.log("The original website content has been imported.");

  const { User } = require("../models");
  const { createAdmin } = require("../lib/accounts");
  if (!(await User.exists({}))) {
    for (const [role, name, email] of [
      ["super_admin", "Local Super Admin", "super@biozone.test"],
      ["content_admin", "Local Content Admin", "owner@biozone.test"],
    ]) console.log(`${role}: ${email}  temporary password: ${await createAdmin({ role, name, email })}`);
  }
  const { port } = require("../config");
  const server = require("../app").listen(port, "127.0.0.1", () => console.log(`BioZone server running on http://127.0.0.1:${port}`));
  const stop = () => server.close(async () => { await mongoose.disconnect(); await mongo.stop({ doCleanup: false }); process.exit(0); });
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
})().catch((err) => { console.error(err); process.exit(1); });
