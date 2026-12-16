// npm run create-admin -- super_admin "Full Name" name@example.com
const { createAdmin } = require("../lib/accounts");
const [role, name, email] = process.argv.slice(2);

require("./connect")(async () => {
  const password = await createAdmin({ role, name, email });
  console.log(`Account created for ${email} (${role}).\nTemporary password: ${password}\nA new password must be chosen at the first sign-in.`);
});
