import { expect } from "chai";
import hre from "hardhat";
import { getAddress } from "viem";

describe("SentinelWalletFactory", () => {
  it("getAddress predicts the address createWallet actually deploys to", async () => {
    const [ownerClient] = await hre.viem.getWalletClients();
    const owner = ownerClient.account.address;
    const salt = 1n;

    const factory = await hre.viem.deployContract("SentinelWalletFactory", []);
    const predicted = await factory.read.getAddress([owner, salt]);

    const publicClient = await hre.viem.getPublicClient();
    const hash = await factory.write.createWallet([owner, salt]);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    const event = receipt.logs.find((log) => log.address.toLowerCase() === factory.address.toLowerCase());
    expect(event).to.not.be.undefined;

    const code = await publicClient.getCode({ address: predicted });
    expect(code).to.not.equal("0x");

    const deployedWallet = await hre.viem.getContractAt("SentinelWallet", predicted);
    expect(getAddress(await deployedWallet.read.owner())).to.equal(getAddress(owner));
  });

  it("deploying the same owner+salt twice reverts (CREATE2 collision)", async () => {
    const [ownerClient] = await hre.viem.getWalletClients();
    const owner = ownerClient.account.address;

    const factory = await hre.viem.deployContract("SentinelWalletFactory", []);
    await factory.write.createWallet([owner, 42n]);

    await expect(factory.write.createWallet([owner, 42n])).to.be.rejected;
  });
});
