//! PerpCast — on-chain settlement program (skeleton).
//!
//! Two products, one program:
//!   1. LMSR binary prediction markets (YES/NO shares, $1 payout).
//!   2. Isolated-margin perpetual positions on SOL/BTC/ETH.
//!
//! This file is an outline: account layouts, instruction handlers and events
//! are sketched with TODOs where math/oracle integration lands. See
//! program/README.md for the roadmap and program/idl/perpcast.json for the
//! instruction surface.

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("PERPC4st11111111111111111111111111111111");

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------

/// A binary prediction market. PDA seeds: ["market", creator.key(), nonce].
#[account]
pub struct Market {
    /// LMSR liquidity parameter b.
    pub liquidity_b: u64,
    /// Outstanding YES shares (scaled by SHARE_DECIMALS).
    pub q_yes: u64,
    /// Outstanding NO shares.
    pub q_no: u64,
    /// Resolution parameters.
    pub asset: Asset,
    pub strike: u64,          // USD, scaled by PRICE_DECIMALS
    pub expiry_ts: i64,
    /// Resolution: None = open, Some(0)=NO won, Some(1)=YES won.
    pub resolved_outcome: Option<u8>,
    pub bump: u8,
}

/// A trader's net position in one outcome of one market.
#[account]
pub struct PredictionPosition {
    pub market: Pubkey,
    pub owner: Pubkey,
    /// Shares held (scaled).
    pub shares: u64,
    /// USDC cost basis paid (scaled).
    pub cost_basis: u64,
    pub side: Side,
    pub bump: u8,
}

/// An isolated-margin perp position.
#[account]
pub struct PerpPosition {
    pub owner: Pubkey,
    pub symbol: Asset,
    pub side: Side,
    /// Size in base units (scaled).
    pub size: u64,
    pub entry_price: u64,     // mark price at open (scaled)
    pub leverage: u8,         // 1..=20
    pub margin: u64,          // USDC posted
    pub opened_at: i64,
    pub bump: u8,
}

/// Program config: fee recipient, oracle account, authorities.
#[account]
pub struct Config {
    pub authority: Pubkey,
    pub usdc_mint: Pubkey,
    /// Pyth/Switchboard price account for mark + resolution prices.
    pub oracle: Pubkey,
    /// Fee in basis points charged on trade notional.
    pub fee_bps: u16,
    pub bump: u8,
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum Asset {
    Sol,
    Btc,
    Eth,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum Side {
    Yes,
    No,
    Long,
    Short,
}

// ---------------------------------------------------------------------------
// Instructions
// ---------------------------------------------------------------------------

#[program]
pub mod perpcast {
    use super::*;

    /// Create a binary market. Permissionless in the demo; on mainnet this
    /// would require a market-creation stake.
    pub fn create_market(
        ctx: Context<CreateMarket>,
        liquidity_b: u64,
        asset: Asset,
        strike: u64,
        expiry_ts: i64,
    ) -> Result<()> {
        let market = &mut ctx.accounts.market;
        market.liquidity_b = liquidity_b;
        market.q_yes = 0;
        market.q_no = 0;
        market.asset = asset;
        market.strike = strike;
        market.expiry_ts = expiry_ts;
        market.resolved_outcome = None;
        market.bump = ctx.bumps.market;
        Ok(())
    }

    /// Buy `shares` of YES or NO. Cost = LMSR cost-function delta, paid in
    /// USDC from trader to pool. Emits PriceUpdate for indexers.
    pub fn buy_shares(
        ctx: Context<TradeShares>,
        side: Side,
        shares: u64,
    ) -> Result<()> {
        // TODO: compute lmsr_cost_delta(&market, side, shares)
        // TODO: transfer USDC trader -> pool token account
        // TODO: update market.q_yes/q_no, position.shares/cost_basis
        // TODO: emit TradeEvent { market, trader, side, shares, cost, price }
        let _ = (ctx, side, shares);
        unimplemented!("see program/README.md roadmap")
    }

    /// Sell `shares` back to the pool for the LMSR payout.
    pub fn sell_shares(
        ctx: Context<TradeShares>,
        side: Side,
        shares: u64,
    ) -> Result<()> {
        let _ = (ctx, side, shares);
        unimplemented!("see program/README.md roadmap")
    }

    /// Resolve an expired market against the oracle price.
    /// Permissionless after expiry_ts; sets resolved_outcome and enables
    /// `redeem` for winning shares.
    pub fn resolve_market(ctx: Context<ResolveMarket>) -> Result<()> {
        let _ = ctx;
        unimplemented!("see program/README.md roadmap")
    }

    /// Redeem winning shares for $1 each after resolution.
    pub fn redeem(ctx: Context<Redeem>) -> Result<()> {
        let _ = ctx;
        unimplemented!("see program/README.md roadmap")
    }

    /// Open an isolated-margin perp position. Margin is transferred from the
    /// trader to the position's escrow token account.
    pub fn open_perp(
        ctx: Context<PerpAccounts>,
        symbol: Asset,
        side: Side,
        size: u64,
        leverage: u8,
    ) -> Result<()> {
        require!(leverage >= 1 && leverage <= 20, PerpcastError::BadLeverage);
        // TODO: read mark price from oracle, compute margin = size*mark/leverage
        // TODO: transfer margin to escrow, init PerpPosition PDA
        let _ = (ctx, symbol, side, size);
        unimplemented!("see program/README.md roadmap")
    }

    /// Close a perp position at the current mark price; settles PnL to the
    /// trader's USDC account.
    pub fn close_perp(ctx: Context<ClosePerp>) -> Result<()> {
        let _ = ctx;
        unimplemented!("see program/README.md roadmap")
    }

    /// Permissionless liquidation once mark price crosses the position's
    /// liquidation price (isolated margin, 0.5% maintenance buffer — same
    /// formula as src/lib/perps.ts).
    pub fn liquidate(ctx: Context<Liquidate>) -> Result<()> {
        let _ = ctx;
        unimplemented!("see program/README.md roadmap")
    }
}

// ---------------------------------------------------------------------------
// Account contexts (signatures only)
// ---------------------------------------------------------------------------

#[derive(Accounts)]
pub struct CreateMarket<'info> {
    #[account(init, payer = creator, space = 8 + 200)]
    pub market: Account<'info, Market>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct TradeShares<'info> {
    #[account(mut)]
    pub market: Account<'info, Market>,
    #[account(mut, has_one = owner)]
    pub position: Account<'info, PredictionPosition>,
    pub owner: Signer<'info>,
    #[account(mut)]
    pub trader_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub pool_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ResolveMarket<'info> {
    #[account(mut)]
    pub market: Account<'info, Market>,
    /// CHECK: oracle price account validated against config in a full impl.
    pub oracle: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct Redeem<'info> {
    #[account(mut, has_one = owner)]
    pub position: Account<'info, PredictionPosition>,
    pub owner: Signer<'info>,
    #[account(mut)]
    pub trader_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub pool_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct PerpAccounts<'info> {
    #[account(init, payer = owner, space = 8 + 160)]
    pub position: Account<'info, PerpPosition>,
    #[account(mut)]
    pub owner: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ClosePerp<'info> {
    #[account(mut, has_one = owner, close = owner)]
    pub position: Account<'info, PerpPosition>,
    #[account(mut)]
    pub owner: Signer<'info>,
}

#[derive(Accounts)]
pub struct Liquidate<'info> {
    #[account(mut, has_one = owner)]
    pub position: Account<'info, PerpPosition>,
    pub liquidator: Signer<'info>,
}

// ---------------------------------------------------------------------------
// Errors & events
// ---------------------------------------------------------------------------

#[error_code]
pub enum PerpcastError {
    #[msg("Leverage must be between 1 and 20")]
    BadLeverage,
    #[msg("Market has not expired yet")]
    MarketNotExpired,
    #[msg("Market already resolved")]
    AlreadyResolved,
    #[msg("Insufficient funds for margin/cost")]
    InsufficientFunds,
}

#[event]
pub struct TradeEvent {
    pub market: Pubkey,
    pub trader: Pubkey,
    pub side: Side,
    pub shares: u64,
    pub cost: u64,
    pub price_cents: u64,
}

#[event]
pub struct PerpEvent {
    pub position: Pubkey,
    pub owner: Pubkey,
    pub symbol: Asset,
    pub side: Side,
    pub size: u64,
    pub entry_price: u64,
    pub leverage: u8,
    pub pnl: i64,
    pub kind: u8, // 0=open 1=close 2=liquidate
}
