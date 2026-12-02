## Decisions

Run npm 10 audit with `--package-lock-only --omit=dev`. Keep the separate audit gate, advisory interpretation and timeout. Build and test jobs retain their dependency installation steps.
