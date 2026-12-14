# Code0 activity guide

The assessment requires Code0 and gives AI tool use 15% of the score. The extension is a development tool. It is separate from the running app. This file contains proposed work only.

1. Open the extracted BarDrop folder in VS Code.
2. Review the [Code0 Marketplace listing](https://marketplace.visualstudio.com/items?itemName=frigga.code0). Check the publisher, permissions and privacy terms. If you trust it, install the extension. The workspace recommendation uses the ID `frigga.code0`.
3. Keep passwords, tokens and database credentials out of prompts. Use the demo database.
4. Use Code0 for at least three activities below. Inspect its suggestions. Make and test your own decisions. Record the actual results in the README.

| Task | Suggested prompt for Code0 | Independent check |
| --- | --- | --- |
| Timing | Explain how music.js and session.js keep word changes on beat. Find a possible timing bug. | Choose Heat Check for one minute. Count 13 lines after the countdown. Compare with a stopwatch. |
| API validation | Review validRound in rules.js. Suggest tests for unsupported lengths and invalid beat indexes. | Add the tests to test/game.test.js. Run npm test and inspect each assertion. |
| Data access | Trace the owner field for saved rounds. Can a client save a result under a different account? | Read the session lookup. Check the database assertion and second account in test/api.test.js. |
| Voice checks | Review how the app handles denied microphone access. Suggest a clearer fallback message. | Deny permission in the browser. Complete four lines and manually save a score. |

For each completed task, record the date, file, question, Code0 suggestion, accepted or rejected changes, independent check and observed outcome. Include a commit ID if available. Do not claim that a proposed task was completed without doing it.

## Public submission

After you complete the log, remove the pending note in the README. Check that the screenshots display and that no secrets are staged. If you use GitHub CLI, run these commands from the project folder after you sign in.

```sh
git init -b main
git add README.md CODE0.md .gitignore .env.example .vscode/extensions.json docs index.html package.json package-lock.json rules.js server src test public
git diff --cached --stat
git commit -m "Build BarDrop freestyle practice and local battles"
gh repo create bardrop --public --source=. --remote=origin --push
gh repo view --web
```

Check the repository in a signed-out window. Send the public URL using the employer's submission channel within 72 hours of receiving the email.
