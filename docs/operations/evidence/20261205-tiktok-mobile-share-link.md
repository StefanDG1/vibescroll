# TikTok mobile share link diagnosis

December 5, 2026. A previously failed saved TikTok short link resolved in Chrome to a desktop post path that included the numeric post ID and omitted the handle. The first-party post data contained the same ID, the author handle and one video. The verified full URL used the author handle and that ID.

A metadata-only comparison in the current production acquisition image reproduced the failure. The original short URL returned a redirect to `https://m.tiktok.com/v/<post-id>.html`, which the reader rejected. In the same sandbox the full URL returned the exact video manifest. The probe did not start an app analysis or acquire media.

The parser now recognizes this exact HTTPS mobile path during a TikTok redirect. It transfers only the numeric ID to the existing desktop post reader, verifies the returned video or photo manifest against that ID, and derives the full URL from the reported author handle. Direct mobile inputs, unrelated mobile paths, foreign hosts and redirects that change an established post ID continue to fail validation. The patched parser acquired metadata for the exact saved short link in the production acquisition image. Both the comparison and the patched probe acknowledged sandbox shutdown.

Twenty-two parser and worker tests passed, including the observed mobile redirect and incorrect destinations. The other Instagram links already pointed to their posts, and the X route normalizes links to a stable status ID. The TikTok finding does not establish a common cause for those metadata failures. Earlier unresolved attempts and the two legacy YouTube saves were outside this diagnostic. [Prior recovery results](launch-20261205-production-post-retry-follow-up.md)
