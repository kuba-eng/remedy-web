# Remedy Web

- Work in a task branch and open a pull request. Keep production deployment and merging separate from review.
- Describe the requested change, affected files, checks run and any remaining blockers in the pull request. Use Czech for summaries to the owner.
- For code changes run npm run lint and npm run build when dependencies and local configuration permit. Report skipped checks. For documentation-only changes inspect the diff.
- Never put credentials, client records or real health data in examples, prompts, logs or pull requests. Use synthetic fixtures.

## Review guidelines

Check for unintended access to private data, authorization regressions and accidental deployment or database changes. Give a reproducible example for each finding. For review-only requests, comment without editing files.
