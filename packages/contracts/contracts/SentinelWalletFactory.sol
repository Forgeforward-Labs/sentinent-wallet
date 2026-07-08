// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./SentinelWallet.sol";

/// @title SentinelWalletFactory
/// @notice Deploys SentinelWallet instances at deterministic CREATE2
/// addresses so a wallet's address can be shown to the user before it is
/// actually deployed on-chain.
contract SentinelWalletFactory {
    event WalletCreated(address indexed wallet, address indexed owner);

    function createWallet(address owner, uint256 salt) external returns (SentinelWallet wallet) {
        bytes32 actualSalt = keccak256(abi.encodePacked(owner, salt));
        wallet = new SentinelWallet{salt: actualSalt}(owner);
        emit WalletCreated(address(wallet), owner);
    }

    function getAddress(address owner, uint256 salt) public view returns (address) {
        bytes32 actualSalt = keccak256(abi.encodePacked(owner, salt));
        bytes32 initCodeHash = keccak256(
            abi.encodePacked(type(SentinelWallet).creationCode, abi.encode(owner))
        );
        return
            address(
                uint160(
                    uint256(
                        keccak256(
                            abi.encodePacked(bytes1(0xff), address(this), actualSalt, initCodeHash)
                        )
                    )
                )
            );
    }
}
