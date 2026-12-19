# Contributing to omp-superpowers

This is the personal `YarikMix/omp-superpowers` repository. Target its `main` branch, not the upstream projects. Preserve the MIT license, attribution and package identity described in [SOURCE.md](SOURCE.md).

## Pull requests

Use the [PR template](.github/PULL_REQUEST_TEMPLATE.md) to explain what changed, why, and which checks passed. State any relevant limits on verification. Keep private environment details, local paths, credentials and session transcripts out of public reports.

## Skill changes

Read the affected skills and their callers. Use `writing-skills` to check each changed decision in a realistic scenario and report what the agent actually did. Follow [testing](docs/testing.md) for OMP and Ponytail checks. A/B is optional for diagnosing a specific regression. Preserve approval, review and verification gates unless changing one is an explicit goal.

## OMP integration

Check version-sensitive behavior against the target OMP release. Run the relevant checks from [CI](.github/workflows/ci.yml). Distinguish static checks from live OMP verification. Follow [README.md](README.md) for installation and updates; do not publish this fork to npm.
