# PerpCast On-Chain Program (skeleton)

This directory contains a documented **Anchor program skeleton** for the
on-chain version of PerpCast. It is intentionally not deployed: deploying to
devnet/mainnet requires real SOL for rent and transaction fees, which is out
of scope for this hackathon submission (zero spend, paper/demo mode only).

## What's here

- `perpcast/Cargo.toml` — Anchor program crate manifest
- `perpcast/src/lib.rs` — program outline: accounts, instructions, events
- `idl/perpcast.json` — IDL-style JSON describing the instruction surface
- `Anchor.toml` — workspace config (devnet cluster)
- `README.md` — this file

## Roadmap: from paper to chain

1. **Markets as PDAs.** Each YES/NO market becomes a PDA seeded by
   `["market", creator, nonce]` holding the LMSR state (`q_yes`, `q_no`,
   `liquidity_b`) plus the resolution parameters (`asset`, `strike`, `expiry`).
2. **Trades as instructions.** `buy_yes`, `buy_no`, `sell_yes`, `sell_no`
   compute the LMSR cost delta on-chain and move USDC between trader and pool
   token accounts. Prices paid are emitted as events for indexers.
3. **Oracle resolution.** At expiry, a Pyth/Switchboard price feed (or a
   multisig attestation for the hackathon) is read; if `price > strike`,
   YES shares redeem $1 each via `resolve_market`.
4. **Perps.** A separate `PerpPosition` PDA tracks isolated margin, entry,
   size, leverage; mark price updates come from the same oracle. Liquidation
   is permissionless — anyone can call `liquidate` once mark crosses the
   liquidation price.
5. **Hedge panel.** The client-side hedge suggestion becomes a composed
   transaction: open prediction position + open offsetting perp in one tx.

## Build notes

The Solana/Anchor toolchain (`anchor`, `solana`, `cargo-build-sbf`) was **not
available in the build environment** for this submission, so `anchor build`
could not be run. The code is written against Anchor 0.30 APIs and is meant
to be compiled with `anchor build -- --features devnet` once the toolchain is
installed (`sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"`).
