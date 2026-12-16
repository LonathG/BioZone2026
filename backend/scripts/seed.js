require("./connect")(async () => {
  console.log((await require("../seed")()) ? "The original website content has been imported." : "Content already exists. Nothing was changed.");
});
