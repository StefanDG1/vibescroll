# Production post recovery follow-up

December 5, 2026 at 23:05 Paris time. Checked the exact twelve unfinished saves from the [production audit](launch-20261205-production-post-recovery.json) on the website serving `619413177267`. The follow-up used the normal subscription retry route on the existing saves. Seven earlier failures had settled at zero credits, their workers had stopped and there was no recorded inference dispatch. Each quote allowed one preparation credit and zero analysis credits. Each request bound the existing post generation and revision to its own retry key.

Four reached Ready. The Instagram Reel has eight frames and a timed speech segment. The Instagram photo post has five images, and each of the two TikTok photo posts has six images. The reader and analysis history agreed on the selected result. Across the four selected results, ten insights were readable, and a JPEG from each result decoded at its recorded dimensions. The existing Catalog policy published all four. Their saved readers select the Catalog copy, and each published receipt links back to the exact private result from its retry. The seven retries settled at four preparation credits in total.

| Still unfinished | Observed blocker |
| --- | --- |
| Four posts across Instagram, TikTok and X | One Instagram Reel, one TikTok link and one X post failed during metadata retrieval on this pass. Their workers stopped and all three settled at zero credits. The fourth, an Instagram photo post, already failed at metadata on the new pipeline during the rollout check. These receipts establish the worker stage. The upstream reason for every access failure is undetermined. |
| Two earlier attempts | The Instagram Reel has an unresolved transcription dispatch. The older TikTok attempt has no confirmed worker startup or stop, despite its empty provider dispatch list. The service still reports both outcomes as unknown. |
| Two YouTube saves | A Short and a standard video remain in the legacy upload-required state. The hosted pipeline handles Instagram, TikTok and X. |

The website recognized the seven settled hosted failures as retryable. The MCP status response still used its older Cloud eligibility check for those cases. The signed-in app route accepted the exact requests, and the Assistant processed the four retained-evidence jobs through the current subscription. [Extraction rollout](launch-20261205-extraction-reliability-production.md)
