# Last orders before midnight

A small browser game for the iPhone with a language model that runs in the browser. It is New Year's Eve, the bell has to ring at midnight, and a magic doll delivers whatever the player writes on a paper strip. The rules and the reasons for them are in [DESIGN.md](DESIGN.md).

- **Model:** Ternary Bonsai 2 2B with [bitgpu](https://github.com/stfurkan/bitgpu) 0.32.0 (WebGPU). The browser loads it once from Hugging Face (429 MB) and keeps it. Nothing that is typed leaves the device.
- **Needs:** Safari or Chrome on iOS 26 or later, or a browser with WebGPU on a computer.
- **Online:** https://irondrake.dev/games/last-orders/, the link to share is https://irondrake.dev/apps/last-orders

## Start

```
npm install --ignore-scripts
npm test             # the rules, without page and model, in two seconds
npm run check        # types
npm run build        # dist/index.html and dist/<version>/, keeps the last four versions
```

`dist/` only needs a server for static files, on `https` or `localhost`. The menu and the button that lead back to the website disappear when the page runs in a frame, because the website shows its own menu there.

`npm run build:test` makes the test version: it sends every played turn (what was typed, what happened, how long the model took) as a POST to `result` next to the page, and says so on its first page. The version for the website does not contain that code.

For work on the page without the model: `?pretend` (a pretended model), `&quick` (everything at high speed), `&slow=0.1` (fast answers).

## How it gets online

Every push to `main` is tested, built and sent to the server by `.github/workflows/deploy.yml`. The key for that, the secret `DEPLOY_KEY`, comes from the server of the website: `bash setup.sh games/last-orders`.

## Files

| | |
|---|---|
| `src/story.ts` | the rules: strips, places, needs, endings. Knows nothing about the page |
| `src/speech.ts` | is a line an order, talk, or both? Kind words, questions, complaints, what the doll does not deliver |
| `src/guard.ts` | people in trouble get help instead of jokes, what else does not belong into the game, and the last check of every sentence that the model writes |
| `src/things.ts` | finds the ordered thing in the list, with number, adjectives and typos |
| `src/roles.ts` | what Bonsai is told in each role, and the forms it fills in |
| `src/lines.json` | all written lines, with variants |
| `src/model.ts` | Bonsai on the phone: loading, one memory per role, recovery after the phone was in the background |
| `src/main.ts`, `stage.ts`, `magic.ts`, `sound.ts`, `style.css` | the page, the pictures in motion, sparks and fireworks, sounds |
| `places/` | the pictures (SVG) and their motion |
| `data/mine/*.txt`, `data/more.txt` | the list of things, format in `data/FORMAT.md` |
| `data/kinds.txt` | what a thing is good for |
| `data/pairs.txt` | written lines for certain pairs, for example the North Wind and the sun |
| `data/build.py` | joins the list into `things.txt`. Run it after every change in `data/` |
| `data/guesses`, `data/targeted`, `data/fresh` | what simulated players typed who did not know the list, for the tests. They are language models in the role of different people |
| `data/strangers.json` | what strangers may type: lines that must get help, lines that must be refused, and harmless ones that must not |
| `tests/rules.mjs` | the tests |
| `licenses.txt` | whose work the game builds on. The build adds the notices of bitgpu |

To add a thing: one line in `data/more.txt`, its emoji in the fitting lines of `data/kinds.txt`, then `python3 data/build.py` and `npm test`.

## Licence

MIT, see [LICENSE](LICENSE). The model, the engine, the word list and the names of the emojis are the work of others and have their own licences, see [licenses.txt](licenses.txt).
