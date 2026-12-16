const mongoose = require("mongoose");
const config = require("./config");

if (!config.mongoUrl) {
  console.error("Missing environment variable: mongodbURL. See .env.example.");
  process.exit(1);
}

mongoose
  .connect(config.mongoUrl)
  .then(() => {
    const server = require("./app").listen(config.port, config.host, () => {
      console.log(`BioZone server running on http://${config.host}:${config.port}`);
    });
    for (const signal of ["SIGINT", "SIGTERM"]) {
      process.on(signal, () => server.close(() => mongoose.disconnect().then(() => process.exit(0))));
    }
  })
  .catch((error) => {
    console.error("Could not connect to the database:", error.message);
    process.exit(1);
  });
