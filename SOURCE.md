# Source provenance

- Personal fork: https://github.com/YarikMix/omp-superpowers
- Package: `@yarikmix/omp-superpowers`, current version `7.1.0-omp.6`, targeting OMP `19.8.14`; personal lineage starts at `7.0.2-omp.4`.
- Direct base: https://github.com/LoneExile/omp-superpowers at commit [`fad5b9e7ec578fbac11c7dbe1b251ceb1d7f19a9`](https://github.com/LoneExile/omp-superpowers/commit/fad5b9e7ec578fbac11c7dbe1b251ceb1d7f19a9), version `7.0.2-omp.3`.
- Original project: https://github.com/obra/superpowers, upstream release `v7.1.0`, commit [`522986dabe61efd8bee711a6ffe30df679cf6195`](https://github.com/obra/superpowers/commit/522986dabe61efd8bee711a6ffe30df679cf6195), selectively adapted for OMP.
- Original lineage: the direct base recorded obra/superpowers `v7.0.2` (`22f0b463e7a5e579904dd6211a520321035526f7`); this is not a wholesale upstream copy.

The original MIT license and copyright notice remain in [LICENSE](LICENSE). Historical fork entries remain in [CHANGELOG.md](CHANGELOG.md). This personal fork is not an official obra / Prime Radiant or LoneExile release.

The personal package ships the repository layout directly: fourteen complete Superpowers skills, five SDD agents, the native OMP extension and plugin manifest. Source and package are OMP-only: other hosts' adapters, tool maps and installation guides are not retained. `@omp-utils/code-review` remains the sole receiving skill owner; this fork does not ship `skills/receiving-code-review/`. No externally owned skill or official vendor is modified by this source change.

Install approved immutable commits from the personal GitHub repository. Release automation validates the package but does not publish to npm. Preserve this provenance, package identity and receiving exclusion when adopting upstream changes.

## Optional visual companion

The former MIT brainstorming server, helper, frame and launch scripts are no
longer shipped here
Their portable behavior now belongs to the independent
[OMP Visual Companion](https://github.com/YarikMix/omp-visual-companion) project,
whose provenance records this repository at
`347d77b1554f145b2fe9ba769930807742bea368` and preserves the upstream MIT notice
Superpowers consumes only the public tools available in the current OMP request
It does not copy the companion runtime, import it or require its installation
