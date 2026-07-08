// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./MockERC20.sol";

/// @notice Minimal Uniswap-V2-Router-style single-pair swap used only in
/// Hardhat unit tests, so SentinelWallet permission tests don't depend on
/// the live BDEX testnet. Mirrors the swapExactTokensForTokens selector
/// shape used by the real BDEX V2 router.
contract MockRouter {
    address public immutable tokenA;
    address public immutable tokenB;
    uint256 public reserveA;
    uint256 public reserveB;
    uint256 public reserveETH;

    constructor(address tokenA_, address tokenB_) {
        tokenA = tokenA_;
        tokenB = tokenB_;
    }

    function addLiquidity(uint256 amountA, uint256 amountB) external {
        MockERC20(tokenA).transferFrom(msg.sender, address(this), amountA);
        MockERC20(tokenB).transferFrom(msg.sender, address(this), amountB);
        reserveA += amountA;
        reserveB += amountB;
    }

    /// @notice Seeds a native-currency/tokenB pool, mirroring how the real
    /// BDEX V2 router pairs WBOT against an ERC20 under the hood.
    function addLiquidityETH(uint256 amountB) external payable {
        MockERC20(tokenB).transferFrom(msg.sender, address(this), amountB);
        reserveETH += msg.value;
        reserveB += amountB;
    }

    function getReserves() external view returns (uint256, uint256) {
        return (reserveA, reserveB);
    }

    /// @notice Mirrors swapExactETHForTokens: spends native currency
    /// (msg.value) for tokenB. Session-key daily limits are tracked on the
    /// `value` passed to SentinelWallet.execute(), so this is the swap shape
    /// agents should use for the daily-limit accounting to be meaningful.
    function swapExactETHForTokens(
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external payable returns (uint256[] memory amounts) {
        require(block.timestamp <= deadline, "expired");
        require(path.length == 2 && path[1] == tokenB, "bad path");

        uint256 amountIn = msg.value;
        uint256 amountOut = (amountIn * reserveB) / (reserveETH + amountIn);
        require(amountOut >= amountOutMin, "insufficient output");

        reserveETH += amountIn;
        reserveB -= amountOut;
        MockERC20(tokenB).transfer(to, amountOut);

        amounts = new uint256[](2);
        amounts[0] = amountIn;
        amounts[1] = amountOut;
    }

    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external returns (uint256[] memory amounts) {
        require(block.timestamp <= deadline, "expired");
        require(path.length == 2, "bad path");
        bool aToB = path[0] == tokenA && path[1] == tokenB;
        bool bToA = path[0] == tokenB && path[1] == tokenA;
        require(aToB || bToA, "bad path tokens");

        (uint256 reserveIn, uint256 reserveOut) = aToB ? (reserveA, reserveB) : (reserveB, reserveA);
        uint256 amountOut = (amountIn * reserveOut) / (reserveIn + amountIn);
        require(amountOut >= amountOutMin, "insufficient output");

        MockERC20(path[0]).transferFrom(msg.sender, address(this), amountIn);
        MockERC20(path[1]).transfer(to, amountOut);

        if (aToB) {
            reserveA += amountIn;
            reserveB -= amountOut;
        } else {
            reserveB += amountIn;
            reserveA -= amountOut;
        }

        amounts = new uint256[](2);
        amounts[0] = amountIn;
        amounts[1] = amountOut;
    }
}
