// npm run restore -- path/to/backup.json
const file = process.argv[2];
require("./connect")(async () => {
  if (!file) throw new Error("Give the path of the backup file.");
  const safety = await require("../lib/backup").restore(file);
  console.log(`Content restored. The content from before was saved as ${safety}.`);
});
