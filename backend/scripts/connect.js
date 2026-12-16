const mongoose = require("mongoose");
const config = require("../config");

// Runs a command line task with a database connection.
module.exports = async (task) => {
  if (!config.mongoUrl) {
    console.error("Missing environment variable: mongodbURL. See .env.example.");
    process.exit(1);
  }
  try {
    await mongoose.connect(config.mongoUrl);
    await task();
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};
