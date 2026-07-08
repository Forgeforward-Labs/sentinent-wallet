import { migrate } from "./db/schema.js";
import { buildServer } from "./api/server.js";
import { startBot } from "./telegram/bot.js";
import { startWatcherLoop } from "./watchers/loop.js";
import { env } from "./lib/env.js";

async function main() {
  migrate();
  startBot();
  startWatcherLoop();

  const app = await buildServer();
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
