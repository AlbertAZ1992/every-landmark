# Security

Report a suspected vulnerability privately to **albertaz1992@gmail.com** with
“EveryLandmark security” in the subject. Include the affected commit or release,
the component and a description of the impact. Keep credentials, private models
and untrusted attachments out of the report. Please avoid public issues for
sensitive reports.

We maintain the latest release and the default branch. Before the first release,
include the commit ID. Maintainers check the report, prepare a fix and explain
which releases and downloads need replacing.

## Review a download

Use the SHA256SUMS attached to the matching GitHub Release. On macOS, run
`shasum -a 256 everylandmark.zip` and compare the result for that file. Check
the source and the permissions of your coding agent before running a Skill.

## Review a contribution

Review proposed models as data using the trusted base revision. Never give
a contributor's scripts access to release tokens. The model review workflow
runs without write access. The release workflow is manual and checks the full
dependency tree before staging downloads. Resolve any advisory before retrying.
