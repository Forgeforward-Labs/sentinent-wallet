import { Bot } from "grammy";
import { env } from "../lib/env.js";
import { countActiveAgents } from "../db/agents.js";
import { getUserByChatId } from "../db/users.js";

let bot: Bot | undefined;

export function getBot(): Bot {
  if (!bot) {
    if (!env.TELEGRAM_BOT_TOKEN) {
      throw new Error("TELEGRAM_BOT_TOKEN is not set");
    }
    bot = new Bot(env.TELEGRAM_BOT_TOKEN);

    bot.command("start", (ctx) => {
      const chatId = ctx.chat.id;
      ctx.reply(
        `Welcome to Sentinel Wallet notifications.\n\n` +
          `Your Chat ID is: ${chatId}\n\n` +
          `Paste this into the Sentinel extension to connect.`
      );
    });

    bot.command("status", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const user = getUserByChatId(chatId);
      if (!user) {
        await ctx.reply("This chat isn't connected to a Sentinel wallet yet.");
        return;
      }
      const count = countActiveAgents(user.wallet_address);
      await ctx.reply(`You have ${count} active agent(s).`);
    });

    bot.command("help", (ctx) => {
      ctx.reply("Sentinel Wallet notification bot. Use /start to get your Chat ID, /status for active agent count.");
    });
  }
  return bot;
}

export async function notify(chatId: string, message: string): Promise<boolean> {
  try {
    await getBot().api.sendMessage(chatId, message, { parse_mode: "HTML" });
    return true;
  } catch (error) {
    console.error(`Failed to notify chat ${chatId}:`, error);
    return false;
  }
}

export function startBot() {
  if (!env.TELEGRAM_BOT_TOKEN) {
    console.warn("TELEGRAM_BOT_TOKEN not set -- Telegram bot disabled.");
    return;
  }
  getBot().start();
  console.log("Telegram bot started.");
}
