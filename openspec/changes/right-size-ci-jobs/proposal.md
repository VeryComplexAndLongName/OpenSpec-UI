## Why
The measured memory peaks of Workbench checks differ substantially. Reserving six GiB for each causes unrelated CI to wait behind short or moderate jobs.

## What Changes
- Cap the main build, audit, change validation, extension and browser jobs independently.
- Preserve the required checks, compiler versions, browser images and release validation.

## Capabilities
### Modified Capabilities
- gitea-quality: Bound each measured quality job.

## Impact
Gitea Actions on the shared CI host. No product release note is needed.
