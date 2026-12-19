# GitHub issues

The only search and filing destination is
`https://github.com/YarikMix/omp-superpowers`. Never route reports upstream.
Local diagnosis does not authorize sending private search terms, a report,
or an attachment to GitHub.

## Search

Agree public-safe symptom terms with your human partner before any network
search. Search open and closed issues in the personal repository:

```bash
gh search issues --repo YarikMix/omp-superpowers --limit 10 "<approved terms>" \
  --json number,state,title --jq '.[] | "\(.number)\t\(.state)\t\(.title)"'
```

If `gh` is unavailable or unauthenticated, hand over
`https://github.com/YarikMix/omp-superpowers/issues` and the safe terms.
Do not broaden scope or assume upstream labels exist.

## File or comment

Fill `templates/issue.md` locally with a minimal safe reproducer, expected
and actual behavior, and only relevant non-sensitive version information.
No required plugin inventory, models, personal paths, session IDs, logs,
transcripts, human-authored summary, or local archive path. Keep the full
report and evidence local. Optional excerpts must be scrubbed and separately
included in the exact publication text for approval.

Show the exact title, body and destination (or existing issue number for a
comment). Create an issue/comment only after explicit approval of that text
and target; a general request for diagnosis or a bundle is not approval.

```bash
gh issue create --repo YarikMix/omp-superpowers --title "<approved title>" --body-file <approved-draft-path>
```

Without `gh`, hand over the personal repository's new-issue page and approved
text. Do not put private content into prefilled URLs. Do not claim publication
until it succeeds.

## Attachments

Bundle preparation is separate: request, chosen redaction level, scrubber,
independent audit until CLEAN, evidence reconciliation, scrub log and file
list, then archive approval. Scrubbing can miss things. Your human partner
must review every file before sharing and separately approve the exact
attachment and public destination. An approved archive is not an approved
upload. Never attach automatically; give the local path privately for manual
browser attachment after these gates.
