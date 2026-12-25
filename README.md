# pred-arb-lab

[![pred-arb-lab showing a 97 cent trade losing money after fees](media/screenshot.jpg)](media/launch-video.mp4)

**[Open the live site](https://adamfaiqfakhri.github.io/pred-arb-lab/)** · [Watch the launch video](media/launch-video.mp4) (voice: elevenlabs.io)

A read-only simulator that shows why a "97¢ for $1.00" prediction-market arbitrage usually loses money once you count fees, slippage and mismatched resolution rules.

> **Educational simulator only. Illustrative demo data. Not financial advice.** It has no wallets, live prices, order placement or network calls.

## The example it opens with

Buy 100 YES contracts at $0.48 on one venue and 100 NO contracts at $0.49 on another. One side always pays $1.00, so the payout looks locked in at $100.

| Step | Amount | Left over |
| --- | ---: | ---: |
| Buy both sides | $97.0000 | $3.0000 |
| YES fee: 0.07 × 100 × 0.48 × 0.52 | $1.7472 | $1.2528 |
| NO fee: 0.05 × 100 × 0.49 × 0.51 | $1.2495 | $0.0033 |
| Slippage: 10 bps of $97 | $0.0970 | **-$0.0937** |

If the two venues use different oracles or cutoff times, both sides can also lose. The app flags that risk next to the numbers.

## What you can do in the app

- Pick one of four demo pairs, then change prices, fee tier, size, days and slippage.
- See gross cost, total fees, net spread, annualized return (APR) and a resolution-risk rating.
- Compare the full cost of a contract pair with its $1.00 payout.
- See how profit shrinks as a bigger order uses up a five-level synthetic order book.
- Compare the two venues' oracle, cutoff and rounding rules side by side.

## Run it

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev      # start the app locally
npm test         # run the engine tests
npm run build    # type-check and build to dist/
npm run studio   # preview and edit the launch video in Remotion Studio
npm run render   # render the launch video to out/pred-arb-lab-demo.mp4
```

The first render downloads a headless Chrome build for Remotion. On Windows, keep the repo in a short folder path, because the renderer cannot start from paths near 260 characters.

## Fee model

Every venue preset uses the same taker-fee formula, which peaks at a price of 50¢:

```text
fee = rate × contracts × price × (1 − price)
```

| Preset | Rate |
| --- | ---: |
| Kalshi taker | 0.07 |
| Kalshi maker (only on series that charge maker fees) | 0.0175 |
| Polymarket US, under $10k in 30 days | 0.11 |
| Polymarket US, $250k or more in 30 days | 0.0695 |
| Polymarket International: sports, finance, tech, elections | 0.05 |
| Polymarket International: crypto, economics, weather | 0.01 |
| Polymarket International: geopolitics | 0.00 |

Rates are dated December 2026 and will change. The Kalshi rates were checked against secondary guides, not Kalshi's own page. Check the official pages: [Kalshi](https://kalshi.com/fee-schedule), [Polymarket US](https://docs.polymarket.us/fees), [Polymarket International](https://docs.polymarket.com/trading/fees).

## Limits of the model

- Fees are not rounded. Real venues round, and that matters when the margin is a fraction of a cent.
- Polymarket International charges 0.05, not 0.01, on 5-minute and 15-minute BTC markets.
- Rebates, promotions, deposit and withdrawal costs, currency conversion and tax are left out.
- The order book is synthetic, and all prices and questions are made up for the demo.
- The risk rating compares three rule fields. It does not replace reading both venues' full rules.

## Project layout

```text
src/engine/      fee, slippage, order-book and risk calculations
src/components/  user interface
data/pairs.json  demo pairs
tests/           engine tests
remotion/        3D launch video with voiceover, using the same engine as the app
```

Built with React, TypeScript, Vite, Tailwind CSS, Recharts, Vitest, Remotion and Three.js. The video's voiceover was made with [elevenlabs.io](https://elevenlabs.io).

## License

[MIT](LICENSE) © 2026 Adam Faiq ([@adamfaiqfakhri](https://github.com/adamfaiqfakhri)). Remotion has [its own license](https://www.remotion.dev/license), which is free for individuals and small companies. The voiceover in `remotion/voiceover.mp3` and `media/launch-video.mp4` is not covered by the MIT license: it was made on ElevenLabs' free plan, so it is for non-commercial use, and "elevenlabs.io" must be in the title wherever the video is published.
