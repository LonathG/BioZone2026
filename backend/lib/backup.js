const fs = require("fs/promises");
const path = require("path");
const { EJSON } = require("mongoose").mongo.BSON;
const config = require("../config");
const models = require("../models");

// Accounts, sessions and the activity log are left out: a content backup should
// not carry password hashes, and restoring must not rewrite history.
const COLLECTIONS = ["Page", "Section", "Location", "ClassEntry", "Post", "Media", "NavItem", "Setting"];
const KEEP = 30;
const NAME = /^biozone-[\dTZ-]+\.json$/;

async function list() {
  const names = (await fs.readdir(config.backupDir).catch(() => [])).filter((n) => NAME.test(n)).sort().reverse();
  return Promise.all(names.map(async (name) => {
    const s = await fs.stat(path.join(config.backupDir, name));
    return { name, size: s.size, createdAt: s.mtime };
  }));
}

async function create() {
  const data = {};
  for (const name of COLLECTIONS) data[name] = await models[name].find().lean();
  await fs.mkdir(config.backupDir, { recursive: true });
  const file = `biozone-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  await fs.writeFile(path.join(config.backupDir, file), EJSON.stringify({ version: 1, data }), { mode: 0o600 });
  for (const old of (await list()).slice(KEEP)) await fs.rm(path.join(config.backupDir, old.name), { force: true });
  return file;
}

async function restore(file) {
  const parsed = EJSON.parse(await fs.readFile(file, "utf8"));
  if (parsed.version !== 1 || COLLECTIONS.some((n) => !Array.isArray(parsed.data?.[n]))) throw new Error("This is not a BioZone backup file.");
  for (const name of COLLECTIONS) {
    // Checked before anything is removed, so a damaged file changes nothing.
    for (const doc of parsed.data[name]) await models[name].hydrate(doc).validate();
  }
  const safety = await create();
  for (const name of COLLECTIONS) {
    await models[name].collection.deleteMany({});
    if (parsed.data[name].length) await models[name].collection.insertMany(parsed.data[name]);
  }
  return safety;
}

module.exports = { list, create, restore, NAME };
