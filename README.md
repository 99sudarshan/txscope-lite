# TXScope Lite

Paste an Ethereum or Base transaction hash and see what happened in plain terms: status, value, network fee, token transfers, the contract function that was called, and the events its contract emitted.

![TXScope Lite showing a decoded 30 USDT transfer on Ethereum](docs/screenshot.png)

## Why I built it

Block explorers show transaction data, but developers often still have to read logs, decode contract calls and investigate failures themselves. I built TXScope to make transactions understandable without digging through raw blockchain data.

This is a small public version. It decodes Ethereum and Base transactions into readable contract calls, token transfers and events. It shows when a transaction failed, but not why. Failure analysis is part of the full project.

## How it works

The browser only talks to `/api/transactions`. The server validates the request, picks a chain adapter, calls the RPC provider and returns one normalized transaction shape, so the UI never handles chain-specific data. RPC URLs stay on the server, and provider errors are replaced with fixed messages before they reach the browser.

A contract call is decoded in one of three ways:

- **Verified:** decoded with the contract's ABI from [Sourcify](https://sourcify.dev).
- **Candidate:** the function selector matched one signature on [4byte.directory](https://www.4byte.directory). The page labels it as a candidate because it may be wrong.
- **Unknown:** no signature matched, or several did, so only the selector is shown.

If Sourcify cannot be reached, the app retries once and then says the contract details are unavailable. An unverified contract gets its own message.

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS, viem, Zod, Vitest and Testing Library.

## Run it

You need Node.js 22.22.2 or later in the 22 line, or 24.15 or later, Yarn 1, and an RPC URL for each network you want to use.

```bash
yarn install
cp .env.example .env.local   # then add your RPC URLs
yarn dev
```

Open http://localhost:3000. To share a lookup, copy the page URL: `/?chain=base&hash=0x…` runs it on load.

Checks: `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build`.

## Add a chain

For another EVM chain:

1. Add its ID to `ChainId` in `src/domain/chain.ts`.
2. Add its name, currency and RPC variable to `src/config/chains.ts`.
3. Add its numeric chain ID to `evmChainIds` in `src/server/chains/evm/evm-abi-resolver.ts`. TypeScript reports an error until you do.
4. Add the RPC variable to `.env.example` and `.env.local`.

For a non-EVM chain, also implement the `ChainAdapter` interface in `src/server/chains/types.ts` and return it from `src/server/chains/registry.ts`, which currently always creates the EVM adapter.

## Current limits

- Ethereum and Base only.
- Failed transactions are marked as failed, without a reason.
- Only calls and events of the contract the transaction was sent to are decoded. Internal calls are not shown, and proxy contracts are not resolved to their implementation.
- Token transfers come from standard ERC-20, ERC-721 and ERC-1155 logs.
- If the RPC node no longer has data for the transaction's block, token names and decimals come from the token's current details.
- On Base, the fee shown does not include the separate L1 data fee.
- Contract addresses and function selectors are sent to Sourcify and 4byte.directory.
- There is no rate limiting or shared cache, so add both before hosting it publicly.

## License

Copyright (c) 2027 Sudarsan Timilsina. All rights reserved. You're welcome to read this code and run it locally to review my work. Please ask me before using it in anything else.
