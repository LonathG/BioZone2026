// Writes the content the website shows if it can never reach the server.
const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "biozone-fallback-"));
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

(async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await require("../seed")();
  const bundle = await require("../cms/bundle").getPublicBundle();
  fs.writeFileSync(path.join(__dirname, "../../frontend/src/content/fallback.json"), `${JSON.stringify(bundle, null, 1)}\n`);
  await mongoose.disconnect();
  await mongo.stop();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
  console.log("Wrote frontend/src/content/fallback.json");
})();
