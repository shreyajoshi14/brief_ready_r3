# BriefReady: Round 3

## Completed improvements
1. **Client reply reconciliation:** numbered or free-text replies turn open items into Confirmed, quoting the reply. A "What changed" list is shown and hand edits to the brief are kept.
2. **Evidence-checked suggestions (Gemini):** kept only if the quote matches the request at the stated position. Shown as Suggested until confirmed.
3. **Saved briefs, versions, export:** stored in the browser, compared line by line, downloaded as PDF, Word or Markdown.

## Round 2 fixes
- Editing did not work: the editors were hidden with no way to open them.
- "We don't need a blog" was marked as a requested feature.
- Definition of done, hosting and support could never be filled in.

## Technical details
Plain HTML, CSS and JavaScript with no build step. `engine.js` (rules), `round3.js` (reconcile, quote check, diff, merge, .docx), `ui3.js` (interface, storage, AI request, export).

## Changes to the plan
- The model gets each word tagged with its character offset, because models count characters poorly and the position check is strict.
- The Gemini key is kept on a small Cloudflare Worker (see SETUP_AI.md), so users need no key. The request text goes to Google only when the button is pressed.
- PDF uses jsPDF. Text outside basic Latin (such as Hindi) opens the print dialog instead, where you choose "Save as PDF".

## Testing
- `npm test`: 22 automated tests pass.
- Headless browser check: example, save, reply, compare, Word and Markdown download, reopen, edit; no page errors.
- Not yet tested: a live Gemini call, PDF download, phone layout, usability with other people.

## Limits
- Reply matching is rule-based. Unnumbered or unusual answers can be missed or misread, so check "What changed".
- Saved briefs stay in one browser on one device.

## Team contributions
Shreya Joshi, team The Clarifiers (sole member): all workstreams.
