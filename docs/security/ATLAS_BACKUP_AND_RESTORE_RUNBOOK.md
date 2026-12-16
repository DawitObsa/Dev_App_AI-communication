# Atlas Backup and Restore Runbook

**Status:** M14.2 procedure documented; no backup subscription, snapshot, restore, or paid Atlas feature was enabled or executed by this repository change.

## Important environment boundary

The repository contains no Atlas project metadata or cluster-tier setting. A private `MONGODB_URI` identifies a server endpoint but does not prove whether the cluster is M0, Flex, or Dedicated. The operator must confirm the tier, region, MongoDB version, backup tab, and data-residency requirements in the Atlas console before choosing a production policy.

Atlas documents the following broad capability differences:

| Tier | Backup posture to verify | Restore boundary |
| --- | --- | --- |
| M0/free | Free-cluster backup may be an optional billed/private-preview feature and is not assumed available. | Do not enable it without explicit cost/terms approval. Use a separate test database and approved database-tools export if permitted. |
| Flex | Atlas-managed daily snapshots may be automatic, with tier-specific retention and restore restrictions. | Confirm the current Atlas rules; do not assume on-demand snapshots or arbitrary collection restore. |
| Dedicated M10+ | Cloud Backup policy and snapshot controls are available according to the selected Atlas plan and project configuration. | Confirm snapshot restore target, version compatibility, region, and whether collection-level restore is supported. |

Current official references:

- [Atlas backup and restore overview](https://www.mongodb.com/docs/atlas/backup-restore-cluster/)
- [Flex cluster backups](https://www.mongodb.com/docs/atlas/backup/cloud-backup/flex-cluster-backup/)
- [Restore from a scheduled or on-demand snapshot](https://www.mongodb.com/docs/atlas/backup/cloud-backup/restore-from-snapshot/)

## Production backup approval checklist

1. Record the Atlas cluster tier, region, MongoDB version, backup feature, retention period, encryption/key ownership, and cost.
2. Obtain data-residency, privacy, and cost approval before enabling or changing backup features.
3. Define RPO/RTO, snapshot retention, restore access roles, and who can approve a restore.
4. Confirm how account deletion and retention requests are represented in retained backups; backups may expire later than live data.
5. Test restore into a separate cluster/database before relying on the procedure.
6. Never use a production URI with `--drop`, `--nsTo`, or a test restore command.

## Separate test-database restore procedure

Use a dedicated test cluster or a separately named database in an approved non-production cluster. Do not reuse the production database name. Store the URIs only in the local process environment; never paste them into source, logs, or tickets.

```powershell
$env:MONGODB_SOURCE_URI = "<private-source-uri>"
$env:MONGODB_RESTORE_URI = "<private-test-target-uri>"
$env:MONGODB_SOURCE_DB = "universal"
$env:MONGODB_RESTORE_DB = "universal_restore_test_YYYYMMDD"

# Run only after confirming the target URI/database is non-production.
mongodump --uri $env:MONGODB_SOURCE_URI --db $env:MONGODB_SOURCE_DB --archive="$PWD\universal-test.archive.gz" --gzip
mongorestore --uri $env:MONGODB_RESTORE_URI --archive="$PWD\universal-test.archive.gz" --gzip --nsFrom "$($env:MONGODB_SOURCE_DB).*" --nsTo "$($env:MONGODB_RESTORE_DB).*"

Remove-Item Env:MONGODB_SOURCE_URI
Remove-Item Env:MONGODB_RESTORE_URI
Remove-Item Env:MONGODB_SOURCE_DB
Remove-Item Env:MONGODB_RESTORE_DB
```

After restore, run the API persistence checks against the test target only:

1. Confirm the restored database contains expected collections and indexes.
2. Start the API with `API_STORAGE=mongo` and the test URI/database.
3. Run health, authenticated export, owner-isolation, and account-deletion checks against test records.
4. Compare record counts and representative non-sensitive fields with the source verification report.
5. Record the restore timestamp, source snapshot/backup ID, target, operator, result, and cleanup approval.
6. Delete the test database only after the evidence is retained; never delete production collections during the drill.

## Current verification result

`mongodump`, `mongorestore`, and `mongosh` are not installed in the current workspace, and no Atlas snapshot restore was attempted. The automated M14.2 tests verify export ownership, consent persistence, retention safety, and the cleanup boundary; they do not claim that a real database restore passed. A real restore drill remains a production-readiness blocker until the separate test target and approved backup source are available.
