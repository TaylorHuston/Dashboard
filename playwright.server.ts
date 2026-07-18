import preparePlaywrightFixture from "./playwright.global-setup.js";

await preparePlaywrightFixture();
await import("./apps/server/src/server.js");
