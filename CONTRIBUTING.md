# Contributing

Bug reports, scripts that lay out badly, and new ideas are all welcome.

## Report a layout problem

Open an issue with the script, the format (wide, tall or square) and a screenshot. A short script that shows the problem is the most useful thing you can send.

## Change the code

1. Run `npm start` and open the editor.
2. Make the change.
3. Run `npm test`. The video tests are skipped unless you have run `npm install` and have FFmpeg.

## Add a word to the language

The language stays small on purpose, because every word is one more thing an AI can get wrong. Before adding one, check that the existing words can't already do the job. Then:

1. Add the word to `src/words.js`.
2. Read it, and draw it, in `src/engine.js`. Give mistakes a clear message that says how to fix them.
3. Describe it in `src/guide.js`, then run `npm run docs`.
4. Add an example or a test. Examples are tested in all three formats.

Scripts must never need exact places. They are there for people who want them. If something lands in the wrong place, fix the layout.

[ROADMAP.md](ROADMAP.md) lists what would help most.

## Add an icon

Draw it on a 100 by 100 grid in `src/icons.js`. It has to be your own drawing, or one whose license allows it to be shared under MIT. Leave out logos and characters. Then run `npm run docs`.

## Add an AI service

If it works like the OpenAI API, it is one line in `services()` in `node/ai.js`. Keep to three rules: a free option always comes first, a key never leaves the local server, and nobody is switched to a paid model without choosing it.

## Release a version

The npm package is called `ersa-motion`, because `ersa` belongs to another project. The command is still `ersa`.

The first version has to be published by hand, from the project folder: `npm login`, then `npm publish`. After that, add a trusted publisher in the package's settings on npmjs.com, with this repository and the workflow `publish.yml`.

For each later version, change `version` in `package.json`, publish a release on GitHub, then open the Actions tab, choose `publish` and select **Run workflow**. It runs the tests and publishes to npm.
