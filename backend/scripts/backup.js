require("./connect")(async () => console.log(`Backup saved: ${await require("../lib/backup").create()}`));
