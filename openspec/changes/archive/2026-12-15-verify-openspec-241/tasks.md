## 1. Gitea quality workflow

- [x] 1.1 Pin OpenSpec 2.4.1 once and use that pin in each of the three existing installation steps.
- [x] 1.2 Verify the workflow diff preserves all three consumers and validate this change with OpenSpec 2.4.1.
- [x] 1.3 Run `node --test scripts/gitea-ci.test.mjs`, including the version-pin contract for all three jobs.

Complete verification runs in Gitea Quality on the pull request.

Gitea Quality [run 14548](http://hppiigit:3000/root/OpenSpec-Workbench/actions/runs/14548) passed on implementation head `97ab6be2ebf2694fe9656de6be8f8214cf9174b0`.
