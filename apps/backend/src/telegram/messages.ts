export const messages = {
  tradingExecuted: (params: {
    action: "buy" | "sell";
    amount: string;
    tokenSymbol: string;
    price: number;
    thresholdPercent: number;
    referencePrice: number;
    spent: number;
    dailyLimit: number;
    txUrl: string;
  }) =>
    `✅ Trading Agent executed\n` +
    `${params.action === "buy" ? "Bought" : "Sold"} ${params.amount} ${params.tokenSymbol} at ${params.price}\n` +
    `Trigger: price ${params.action === "buy" ? "dropped" : "rose"} ${params.thresholdPercent}% from ${params.referencePrice}\n` +
    `Spent: ${params.spent} (${(params.dailyLimit - params.spent).toFixed(4)} remaining today)\n` +
    `Tx: ${params.txUrl}`,

  tradingFailed: (params: { reason: string; spentToday: number; dailyLimit: number; required: number }) =>
    `❌ Trading Agent failed\n` +
    `Reason: ${params.reason}\n` +
    `Spent today: ${params.spentToday} / ${params.dailyLimit}\n` +
    `Trade required: ${params.required}\n` +
    `No action taken.`,

  tradingReverted: () =>
    `❌ Trading Agent transaction reverted\n` +
    `Your funds were not spent.\n` +
    `Agent will retry on next trigger.`,

  priceAlert: (params: { tokenSymbol: string; condition: "above" | "below"; target: number; current: number }) =>
    `🔔 Price Alert\n` +
    `${params.tokenSymbol} ${params.condition === "below" ? "dropped below" : "rose above"} ${params.target}\n` +
    `Current price: ${params.current}\n` +
    `Triggered at: ${new Date().toUTCString()}`,

  walletActivity: (params: { watched: string; from: string; value: string; txUrl: string }) =>
    `👀 Wallet Activity\n` +
    `Transaction detected on ${params.watched}\n` +
    `From: ${params.from}\n` +
    `Value: ${params.value}\n` +
    `Tx: ${params.txUrl}`,

  gasAlert: (params: { gwei: number }) =>
    `⛽ Gas Price Alert\nGas dropped below target\nCurrent: ${params.gwei} gwei\nGood time to transact.`,

  balanceAlert: (params: { tokenSymbol: string; current: number; threshold: number; wallet: string }) =>
    `📉 Balance Alert\n` +
    `Your ${params.tokenSymbol} balance dropped below ${params.threshold}\n` +
    `Current balance: ${params.current} ${params.tokenSymbol}\n` +
    `Wallet: ${params.wallet}`,

  expiryWarning: (params: { agentLabel: string }) =>
    `⏰ ${params.agentLabel} expires tomorrow\nCreate a new agent to continue automation.`,

  limitWarning: (params: { agentLabel: string; spent: number; dailyLimit: number }) =>
    `⚠️ ${params.agentLabel}\n` +
    `Daily spend: ${params.spent} / ${params.dailyLimit} (${((params.spent / params.dailyLimit) * 100).toFixed(0)}%)\n` +
    `Remaining capacity may not cover next trigger.`,

  revoked: (params: { agentLabel: string }) =>
    `🚫 ${params.agentLabel} revoked\nSession key invalidated on-chain.\nNo further actions will execute.`,
};
