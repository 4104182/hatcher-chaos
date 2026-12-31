# Contributing to Hatcher Chaos

Start with the [browser demo](https://hatcher.host/opensource/chaos) or run the [native fixture](README.md#build-and-verify). Issues and pull requests are welcome. For a new fault, describe what the tool does, when it fails and which counters should change.

## Test a change

- Engine changes require Blood 0.0.28 and Clang on Linux or WSL. Run `bash scripts/engine.sh` from the root and include the rebuilt `web/engine.wasm` with the source. Add a deterministic fixture with a fixed seed and a failure case.
- For web changes use Node 24, `npm ci`, `npm run build`, `npm test` and `npm run qa` with Chrome. Verify the offline HTML at narrow and desktop widths. Keep screenshots synthetic.
- A documentation change can be checked by following the updated instructions. In your PR, list what you ran and anything you could not verify.

Keep the engine independent of network services and account data. Check that the CLI and the browser agree when they receive identical inputs. Document new data fields and how old recordings are handled.

Please read our [code of conduct](CODE_OF_CONDUCT.md). Report sensitive issues [privately](SECURITY.md).
