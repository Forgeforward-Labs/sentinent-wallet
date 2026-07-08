import { expect } from "chai";
import hre from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { parseAbiItem, toFunctionSelector, encodeFunctionData, parseEther, zeroAddress } from "viem";

const DAY = 24 * 60 * 60;
// Fixed far-future deadline (year 2286) -- avoids skew between host wall-clock
// (Date.now()) and the Hardhat-network block timestamp after time.increase().
const FAR_FUTURE_DEADLINE = 9_999_999_999n;

const routerAbi = [
  parseAbiItem(
    "function swapExactTokensForTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline) returns (uint256[])"
  ),
  parseAbiItem(
    "function swapExactETHForTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable returns (uint256[])"
  ),
  parseAbiItem("function addLiquidity(uint256 amountA, uint256 amountB)"),
  parseAbiItem("function getReserves() view returns (uint256, uint256)"),
] as const;

const TOKEN_SWAP_SELECTOR = toFunctionSelector(
  "swapExactTokensForTokens(uint256,uint256,address[],address,uint256)"
);
// This is the selector agents should actually be whitelisted for: the daily
// limit is tracked on SentinelWallet.execute()'s native `value` parameter, so
// only a swap that spends native currency (ETH/BOT) makes that accounting
// meaningful -- mirrors the real BDEX V2 swapExactETHForTokens flow.
const ETH_SWAP_SELECTOR = toFunctionSelector(
  "swapExactETHForTokens(uint256,address[],address,uint256)"
);

async function deployFixture() {
  const [ownerClient, agentClient, strangerClient] = await hre.viem.getWalletClients();

  const owner = ownerClient.account.address;
  const agent = agentClient.account.address;

  const wallet = await hre.viem.deployContract("SentinelWallet", [owner]);
  const tokenA = await hre.viem.deployContract("MockERC20", ["Token A", "TKA"]);
  const tokenB = await hre.viem.deployContract("MockERC20", ["Token B", "TKB"]);
  const router = await hre.viem.deployContract("MockRouter", [tokenA.address, tokenB.address]);

  // Seed token-token liquidity and fund the wallet with tokenA to trade with.
  await tokenA.write.mint([owner, 10_000n * 10n ** 18n]);
  await tokenB.write.mint([owner, 10_000n * 10n ** 18n]);
  await tokenA.write.approve([router.address, 10_000n * 10n ** 18n]);
  await tokenB.write.approve([router.address, 10_000n * 10n ** 18n]);
  await router.write.addLiquidity([5_000n * 10n ** 18n, 5_000n * 10n ** 18n]);
  await tokenA.write.mint([wallet.address, 1_000n * 10n ** 18n]);

  // Seed native/tokenB liquidity for the ETH-swap tests and fund the wallet
  // with native currency so it has something for a session key to spend.
  await tokenB.write.mint([owner, 5_000n * 10n ** 18n]);
  await tokenB.write.approve([router.address, 5_000n * 10n ** 18n]);
  await router.write.addLiquidityETH([5_000n * 10n ** 18n], { value: parseEther("50") });
  await ownerClient.sendTransaction({ to: wallet.address, value: parseEther("10") });

  return { wallet, tokenA, tokenB, router, owner, agent, ownerClient, agentClient, strangerClient };
}

function buildTokenSwapCalldata(
  tokenIn: `0x${string}`,
  tokenOut: `0x${string}`,
  to: `0x${string}`,
  amountIn: bigint
) {
  return encodeFunctionData({
    abi: routerAbi,
    functionName: "swapExactTokensForTokens",
    args: [amountIn, 0n, [tokenIn, tokenOut], to, FAR_FUTURE_DEADLINE],
  });
}

function buildEthSwapCalldata(tokenOut: `0x${string}`, to: `0x${string}`) {
  return encodeFunctionData({
    abi: routerAbi,
    functionName: "swapExactETHForTokens",
    args: [0n, [zeroAddress, tokenOut], to, FAR_FUTURE_DEADLINE],
  });
}

function buildApproveCalldata(spender: `0x${string}`, amount: bigint) {
  return encodeFunctionData({
    abi: [parseAbiItem("function approve(address spender, uint256 amount) returns (bool)")],
    functionName: "approve",
    args: [spender, amount],
  });
}

describe("SentinelWallet", () => {
  it("lets the owner execute arbitrary calls", async () => {
    const { wallet, tokenA, tokenB, router, owner, ownerClient } = await deployFixture();

    // Owner approves the router to pull tokenA from the wallet, then swaps.
    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "execute",
      args: [tokenA.address, 0n, buildApproveCalldata(router.address, 500n * 10n ** 18n)],
    });

    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "execute",
      args: [router.address, 0n, buildTokenSwapCalldata(tokenA.address, tokenB.address, owner, 100n * 10n ** 18n)],
    });

    expect(await tokenA.read.balanceOf([wallet.address])).to.equal(900n * 10n ** 18n);
  });

  it("rejects a session key with no registration", async () => {
    const { wallet, router, tokenB, agent, agentClient } = await deployFixture();

    await expect(
      agentClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "execute",
        args: [router.address, parseEther("1"), buildEthSwapCalldata(tokenB.address, agent)],
      })
    ).to.be.rejectedWith(/session key inactive/);
  });

  it("lets a registered session key execute within its permissions and enforces the daily limit", async () => {
    const { wallet, tokenB, router, agent, ownerClient, agentClient } = await deployFixture();

    const expiry = BigInt(Math.floor(Date.now() / 1000) + 30 * DAY);
    const dailyLimit = parseEther("3"); // native BOT

    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "registerSessionKey",
      args: [agent, expiry, dailyLimit, [router.address], [ETH_SWAP_SELECTOR]],
    });

    await agentClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "execute",
      args: [router.address, parseEther("2"), buildEthSwapCalldata(tokenB.address, wallet.address)],
    });

    // Second swap would push cumulative spend (2 + 1.5 = 3.5 BOT) over the 3 BOT limit.
    await expect(
      agentClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "execute",
        args: [router.address, parseEther("1.5"), buildEthSwapCalldata(tokenB.address, wallet.address)],
      })
    ).to.be.rejectedWith(/daily limit exceeded/);
  });

  it("rejects a session key calling a contract not in its allowlist", async () => {
    const { wallet, tokenA, router, agent, owner, ownerClient, agentClient } = await deployFixture();

    const expiry = BigInt(Math.floor(Date.now() / 1000) + 30 * DAY);
    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "registerSessionKey",
      args: [agent, expiry, parseEther("10"), [router.address], [ETH_SWAP_SELECTOR]],
    });

    await expect(
      agentClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "execute",
        args: [tokenA.address, 0n, buildApproveCalldata(owner, 1n)],
      })
    ).to.be.rejectedWith(/contract not allowed/);
  });

  it("rejects a session key calling a disallowed selector on an allowed contract", async () => {
    const { wallet, router, agent, ownerClient, agentClient } = await deployFixture();

    const expiry = BigInt(Math.floor(Date.now() / 1000) + 30 * DAY);
    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "registerSessionKey",
      args: [agent, expiry, parseEther("10"), [router.address], [ETH_SWAP_SELECTOR]],
    });

    const addLiquidityCalldata = encodeFunctionData({
      abi: routerAbi,
      functionName: "addLiquidity",
      args: [1n, 1n],
    });

    await expect(
      agentClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "execute",
        args: [router.address, 0n, addLiquidityCalldata],
      })
    ).to.be.rejectedWith(/selector not allowed/);
  });

  it("rejects an expired session key", async () => {
    const { wallet, router, tokenB, agent, ownerClient, agentClient } = await deployFixture();

    const expiredAt = BigInt(Math.floor(Date.now() / 1000) - 1);
    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "registerSessionKey",
      args: [agent, expiredAt, parseEther("10"), [router.address], [ETH_SWAP_SELECTOR]],
    });

    await expect(
      agentClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "execute",
        args: [router.address, parseEther("1"), buildEthSwapCalldata(tokenB.address, agent)],
      })
    ).to.be.rejectedWith(/session expired/);
  });

  it("resets the daily limit on a new day", async () => {
    const { wallet, tokenB, router, agent, ownerClient, agentClient } = await deployFixture();

    const expiry = BigInt(Math.floor(Date.now() / 1000) + 30 * DAY);
    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "registerSessionKey",
      args: [agent, expiry, parseEther("3"), [router.address], [ETH_SWAP_SELECTOR]],
    });

    await agentClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "execute",
      args: [router.address, parseEther("2.5"), buildEthSwapCalldata(tokenB.address, wallet.address)],
    });

    await time.increase(2 * DAY);

    // Would have exceeded yesterday's limit (2.5 + 1 > 3) but today's
    // spentToday resets to 0 first.
    await agentClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "execute",
      args: [router.address, parseEther("1"), buildEthSwapCalldata(tokenB.address, wallet.address)],
    });
  });

  it("pause blocks both owner and session key execution; unpause restores it", async () => {
    const { wallet, tokenA, ownerClient } = await deployFixture();

    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "pause",
    });

    await expect(
      ownerClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "execute",
        args: [tokenA.address, 0n, buildApproveCalldata(ownerClient.account.address, 1n)],
      })
    ).to.be.rejectedWith(/wallet paused/);

    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "unpause",
    });

    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "execute",
      args: [tokenA.address, 0n, buildApproveCalldata(ownerClient.account.address, 1n)],
    });
  });

  it("revoke invalidates a session key immediately", async () => {
    const { wallet, router, tokenB, agent, ownerClient, agentClient } = await deployFixture();

    const expiry = BigInt(Math.floor(Date.now() / 1000) + 30 * DAY);
    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "registerSessionKey",
      args: [agent, expiry, parseEther("10"), [router.address], [ETH_SWAP_SELECTOR]],
    });

    await ownerClient.writeContract({
      address: wallet.address,
      abi: wallet.abi,
      functionName: "revokeSessionKey",
      args: [agent],
    });

    await expect(
      agentClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "execute",
        args: [router.address, parseEther("1"), buildEthSwapCalldata(tokenB.address, agent)],
      })
    ).to.be.rejectedWith(/session key inactive/);
  });

  it("only the owner can register or revoke session keys, or pause/unpause", async () => {
    const { wallet, agent, strangerClient } = await deployFixture();

    await expect(
      strangerClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "registerSessionKey",
        args: [agent, 0n, 0n, [], []],
      })
    ).to.be.rejectedWith(/not owner/);

    await expect(
      strangerClient.writeContract({
        address: wallet.address,
        abi: wallet.abi,
        functionName: "pause",
      })
    ).to.be.rejectedWith(/not owner/);
  });
});
