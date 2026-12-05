# Use the existing VibeScroll UI kit in Carbon

December 1, 2026 · Selected design direction

The owner preferred Carbon from the palette comparison, named Linear as a design reference and selected the VibeScroll UI kit in Carbon after the working component comparison. Color should help people recognize a state, action or source. The owner asks for the full web UI upgrade to be planned against the earlier audit and their feedback.

Use the existing shared UI kit and its Radix behavior as the foundation. The signed-in app and public site should share semantic colors, type roles, core controls and recognizable source treatment. Use the existing Home media and cited insight pattern for Posts, the reader and Knowledge as applicable. Give marketing the scale and content hierarchy needed to explain the product to first-time visitors.

Use the Base UI combobox for the searchable Posts category picker and React Aria Tree for Knowledge. Each addresses a specific interaction and takes its appearance from Carbon. Keep the existing kit and Radix controls for the rest. The shared theme uses neutral surfaces, blue action and selection, and distinct state colors. [Implemented tokens](../../packages/ui/carbon.css)

The [Carbon upgrade plan](../design/CARBON-UPGRADE-PLAN.md) tracks affected screens, behavior, evidence and acceptance. The [design preferences](../design/DESIGN-TASTE.md) record owner feedback, and the [design guidelines](../../DESIGN.md) describe the implemented direction. This decision follows the [design review workflow](250-design-review-and-owner-preferences.md).
