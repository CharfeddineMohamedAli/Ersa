# Contributing

Bug reports, scripts that lay out badly, and new ideas are all welcome.

## Report a layout problem

Open an issue with the script, the format (wide, tall or square) and a screenshot. A short script that shows the problem is the most useful thing you can send.

## Change the code

1. Get the code with `git clone https://github.com/drosofray/Ersa.git`, then run `npm start` in its folder and open the editor.
2. Make the change.
3. Run `npm test`. The video tests are skipped unless you have run `npm install` and have FFmpeg.

## Add a word to the language

The language stays small on purpose, because every word is one more thing an AI can get wrong. Before adding one, check that the existing words can't already do the job. Then:

1. A new thing gets its own file in `src/things/`, which says how it is read, changed and drawn. Then add it to the list in `src/things/index.js`, which explains what such a file can hold. `src/things/dots.js` is a short one to start from.
2. A new action goes in `src/language/act.js`, and its word in `src/language/words.js`. Give mistakes a clear message that says how to fix them.
3. Describe it in `src/language/guide.js`, then run `npm run docs`. Add it to `reference/commands.js` too, or a test will remind you.
   If people have other words for it, add them to `src/language/natural.js`.
4. Add an example or a test. Examples are tested in all three formats.

Scripts must never need exact places. They are there for people who want them. If something lands in the wrong place, fix the layout.

[ROADMAP.md](ROADMAP.md) lists what would help most.

## Add an icon

Draw it on a 100 by 100 grid in `src/data/icons.js`. It has to be your own drawing, or one whose license allows it to be shared under MIT. Leave out logos and characters. Then run `npm run docs`.

## Add an AI service

If it works like the OpenAI API, it is one line in `services()` in `node/ai.js`. Keep to three rules: a free option always comes first, a key never leaves the local server, and nobody is switched to a paid model without choosing it.

## Release a version

The npm package is called `ersa-motion`, because `ersa` belongs to another project. The command is still `ersa`.

The workflow `publish.yml` needs to be added once as a trusted publisher, in the package's settings on npmjs.com.

For each version, change `version` in `package.json`, publish a release on GitHub, then open the Actions tab, choose `publish` and select **Run workflow**. It runs the tests and publishes to npm.
