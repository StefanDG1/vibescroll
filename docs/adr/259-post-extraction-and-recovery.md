# Make hosted post extraction and recovery explicit

December 5, 2026. Live.

The [production audit](../operations/evidence/launch-20261205-production-post-recovery.json) found seven metadata failures, one worker isolation failure, two unresolved attempts, and two legacy YouTube saves. One metadata failure recurred after the earlier Reel and broker fixes. Historical receipts do not identify the upstream response for every failure.

Use the same acquisition changes for eligible managed and Assistant jobs. Retry one 502, 503 or 504 during public-page retrieval, on the same permitted URL and within the existing request limit. Honor Retry-After and preserve redirect and post identity checks. An identical repeated TikTok manifest can represent the same post. Conflicting manifests still fail. If an Instagram embed has the right post but lacks an attachment URL, try the existing first-party post page and require its complete typed manifest. Explicit access refusals, conflicting identities and incomplete attachment counts keep their existing failure behavior.

Carry fixed worker issue codes to the post reader. Keep raw provider output inside the worker. A failed request and a request with an unresolved outcome have distinct messages and retry behavior. An approved Assistant retry checks the exact saved source and uses its retained evidence when possible. A cancelled request can be recovered when the matching attempt proves it expired before claim, with the original financial receipt preserved. Failed tool setup is settled when the worker proves it never requested a sandbox. An ambiguous sandbox request or provider dispatch remains unresolved.

Keep YouTube outside hosted analysis options under the existing provider scope. Keep catalog publication independent of private analysis. The current storage allowance still governs shared copies.

The test fixtures cover transient retry, access refusal, Retry-After, exact short-link photo identity, identical and conflicting manifests, complete Instagram fallback, settled and unresolved startup failures, and explicit retry through the normal app endpoints. The live retry of a previously blocked Instagram post reached metadata, settled at zero credits and recorded that complete post details were unavailable. [Production verification](../operations/evidence/launch-20261205-extraction-reliability-production.md)

The owner removed the cumulative engineering spending cap for ongoing work. This supersedes the November 5 R155 €17 cap and earlier cumulative engineering allowances. Routine releases use current provider funding and usage. The separate Vercel usage limit and earlier unsettled provider reservations still apply. The existing hourly Convex monitor covers ongoing usage.
