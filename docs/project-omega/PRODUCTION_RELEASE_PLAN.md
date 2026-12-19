# Production promotion and rollback

Commercial launch is NO-GO. Use the [candidate evidence](../../PROJECT_OMEGA_LAUNCH_READINESS_REPORT.md#candidate-recheck), [configuration and smoke checklist](29_GATE5_PRODUCTION_PREPARATION.md), [backup and recovery](11_BACKUP_AND_RECOVERY.md), and [operations runbook](10_PRODUCTION_RUNBOOK.md).

1. Record the approved candidate, successful CI, protected Preview deployment and current Production deployment. Confirm rollback anchor 0b191f9 / 9735fdcd-828a-40e1-8ae0-b78b97b5a3d4 remains selectable. Securely capture compatible configuration revisions and verify which Pages and Worker settings require separate rollback.
2. Before GO, collect the actual refund, merchant/legal approval, isolated database and migration evidence, controlled Auth and email delivery, and a restore drill into a scratch target. Track database, Auth and Storage recovery coverage individually.
3. After written owner GO naming the SHA, merge the release PR into main and confirm that Cloudflare deploys the approved revision. Run the documented smoke checks with outbound paused and Live recovery false. Use non-financial probes.
4. If critical checks fail, stop affected checkout/dispatch paths, pause outbound and preserve pending payment events. Open Cloudflare Workers & Pages → algotech-website → Deployments and roll back to the recorded compatible Production deployment. Verify the revision, compatible bindings, payment Worker state and public smoke results. Coordinate a Git revert to prevent redeploying the failed release.
5. Preserve database state and reconcile outstanding orders and webhook events before resuming service. Use the recovery plan for a separately approved restore into an isolated target. Record incident scope, provider event IDs, verification and owner notification.

## Release automation and evidence

- The existing GitHub CI workflow validates pull requests and Preview pushes. The existing Cloudflare Pages Git integration deploys the production branch after merge. Before approving the PR, record the reviewed source SHA, verify that Preview and main are the intended branches, and confirm today's selectable Production rollback deployment in Cloudflare. If the PR merge produces a different SHA, capture that SHA and verify that Cloudflare built it from the approved content.
- Run `node scripts/omegaReleaseSmoke.mjs preview <unique-deployment-origin>` after a protected Preview publication. The argument is the unique deployment origin shown by Pages. After an approved Production promotion, run `node scripts/omegaReleaseSmoke.mjs production`. These probes make read-only HEAD requests. Use the hosted workflow checklist for Auth and tenant isolation, and the Cloudflare dashboard for deployed SHA and Worker version.
- Record the rollback deployment, previous Production configuration revision and separate Worker version before merge. If a rollback is authorized and triggered, use the Pages production rollback and the Worker rollback separately where applicable. Repeat the appropriate public/Access probes, check compatible bindings, reconcile provider events and maintain outbound pause while investigating.

[Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) · [Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).
