## Context

Workbench runs its quality checks on the native slot. The existing `ci-short` label is available on regular pull request runners and on the borrowed OpenSpec slot when native work is idle.

## Decisions

Route the production dependency audit and authored changeset check to `ci-short`. Their existing one-CPU containers fit its two-GiB limit with swap disabled. Adding capacity would not measure whether the existing pool can absorb them. Moving extensions, browser tests, or the final gate would broaden the pilot beyond the two measured short checks.

## Non-Goals

The pilot covers runner selection for the two named jobs. The product and the required quality policy are outside its scope.

## Risks / Trade-offs

Short checks may compete with ordinary pull requests for the regular runners. Compare assignment and host admission waits for separate cohorts before and after the pilot. Revert the two runner labels if the evidence shows that the improvement came at the expense of the ordinary pull request queue.
