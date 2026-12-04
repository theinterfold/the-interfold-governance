# Aztec testnet deployment (private ballots on Aztec)

This guide moves the private stage of a **testnet** DAO from Sepolia ballots to Aztec ballots.
Weights stay the BondedVotes `getPastVotes(slot, snapshot) / divisor` of the round. Nothing here is
for mainnet. Nothing in this guide deploys by itself: each step is run by the operator.

## What changes in the governance contracts

Nothing in the Solidity. `CrispVoting` talks to its E3 program through `earliestVotingStart()`,
`availabilityFinalizationWindow()`, `decodeTally(e3Id)` and `votingPowerDivisorOf(e3Id)`, and encodes the seven-field
`customParams` of `CRISPProgram`. `CRISPAztecVotesProgram` implements all of these, so the DAO only needs its address in
`CRISP_PROGRAM_ADDRESS`. Two differences:

- `availabilityFinalizationWindow()` is `0`: the E3 input window ends at the voting end and no Avail tail exists. The Interfold
  compute window (604800 s on Sepolia) must be at least the program's `remoteFinalityWindow()` (10800 s); the program checks
  this at request time.
- Ballots go to Aztec and L1 sees only the input root. Weights reach Aztec through the permissionless L1 `enroll`.

## Steps

1. Deploy the Aztec side and the L1 program first (CRISP repo, `extensions/aztec`). Record the
   `CRISPAztecVotesProgram` address. Register it in Interfold (`e3Programs(address)` must return
   `true`).
2. Check the compute window:
   ```bash
   cast call $INTERFOLD 'getTimeoutConfig()((uint256,uint256,uint256))' --rpc-url "$RPC_URL"
   # the second value (compute window) must be >= remoteFinalityWindow()
   cast call $PROGRAM 'remoteFinalityWindow()(uint256)' --rpc-url "$RPC_URL"
   cast call $PROGRAM 'availabilityFinalizationWindow()(uint256)' --rpc-url "$RPC_URL"   # expect 0
   ```
3. In `contracts/.env` set `CRISP_PROGRAM_ADDRESS` to the votes program. Keep `MINIMUM_DURATION`
   and `SPP_PRIVATE_VOTE_DURATION` at or above the program's `minVotingDuration()`.
4. Redeploy the DAO: `make deploy`. The program address is fixed in the plugin and cannot be
   changed later, so a program change needs a new DAO.
5. `make sync-env`. It copies `CRISP_PROGRAM_ADDRESS` to `NEXT_PUBLIC_CRISP_PROGRAM_ADDRESS` in
   `app/.env`. Set `NEXT_PUBLIC_CRISP_VOTING_CHAIN=aztec` in the app env.
6. Point the CRISP server at the program with `PROGRAM_KIND=aztec-votes`, and start the keeper in
   `votes` mode (CRISP repo docs). The server relays the L1 `enroll` so voters pay nothing.
7. Fork-test one proposal before use: create, enroll, vote, close, tally, execute.

## Current testnet deployment

Sepolia (11155111), Interfold v0.20.0 `0x5611c8aa517FE57D05229Ff94eA37E88b1b8FDDB`, Aztec testnet (rollup version
679261766). Requests use parameter set 4 (`insecure-64`) and the minimum committee.

| Contract | Address |
| --- | --- |
| `CRISPAztecVotesProgram` (Sepolia, block 12268632) | `0x6395e7646664255dB0d22885bB2f7f1D564cb977` |
| `CrispAztecVotes` (Aztec, block 98985) | `0x2370c0af8f2381594ae4fed229fa41a5474ed97cc5c7e790870f30facf626a6d` |
| BondedVotes (voting token) | `0x9e32510C3249Bb0EfBC363929ED7278406a6e8B4` |
| DAO | `0xBd845cC7D823D6f62197B3Af38224Faf02B9f186` |
| CRISP plugin (private body) | `0x6aC4425d7B90209110a0f7a1f4b073F55ac1991E` |
| TokenVoting plugin (public body) | `0x60C9B6f731b089d457a0B4Ea6bb6E192E09D4418` |
| SPP, private process | `0x3cFD800693d4BCAF72Fd31AB17eBaF3fFFfC84C2` |
| SPP, public process | `0x4f8D50df653E19cCE2A9f41E6c95Dd72eBbCf954` |
| `VotingFaucet` | `0x5314B8546363B37225046D19F38955470cd8c413` |

Plugin deployment block 12268678. The CRISP server for this program is served at
`https://private-crisp.theinterfold.com/aztec-gov` (infra `playbooks/crisp-aztec-gov.yml`). On Sepolia, `forge script` needs
`--gas-estimate-multiplier 450`: 900 pushes the `CrispVoting` deployment past the block gas limit (200 M).

### Avail data availability (2026-12-04)

The program, the Aztec contract, the DAO and the faucet above replace the deployment of 2026-11-27 (DAO `0x2ddc…5D9`,
program `0xb427…7275`, faucet `0x2D91…9BC7`, `CrispAztecVotes` `0x28fe…a620`, plugins and SPPs of that DAO). The program
verifies the aggregate ciphertext with `AvailVectorXDataAvailabilityVerifier` `0x7a692d2417449FC8f232DF368564A6B0A25D0B23`
(Sepolia bridge `0x967F7DdC4ec508462231849AE81eeaa68Ad01389`, VectorX `0xe542dB219a7e2b29C7AEaEAce242c9a2Cd528F96`), where the
old program used the mock verifier. The verifier of a program is immutable, so this needed a new program and a new DAO.
The new DAO has `EXECUTE_PERMISSION` on the veDAO (Multisig proposal, tx `0x9c39fcd665faca6a75430a0f199177c0218e94f425ee8e8f7ee95056395d0763`).
The faucet holds 10,000,000 FOLD and 100,000 MockUSDC; the old faucet keeps its FOLD. App values that change:
`NEXT_PUBLIC_DAO_ADDRESS`, `NEXT_PUBLIC_CRISP_VOTING_PLUGIN_ADDRESS`, `NEXT_PUBLIC_TOKEN_VOTING_PLUGIN_ADDRESS`,
`NEXT_PUBLIC_SPP_PRIVATE_ADDRESS`, `NEXT_PUBLIC_SPP_PUBLIC_ADDRESS`, `NEXT_PUBLIC_PLUGIN_DEPLOYMENT_BLOCK`,
`NEXT_PUBLIC_CRISP_PROGRAM_ADDRESS`, `NEXT_PUBLIC_AZTEC_CONTRACT_ADDRESS` and `NEXT_PUBLIC_FAUCET_ADDRESS`.

## CRISP SDK

The app uses `@crisp-e3/sdk@0.29.0` and `@crisp-e3/aztec@0.29.0`, the production CRISP release built against Interfold
v0.20.0. It holds the real `insecure-64` and `secure-8192` bundles and selects one from the round's parameter set.
