## Summary
Briefly explain what this Pull Request changes and why.

## Related Issue
Closes #(issue)

## Type of Change
- [ ] Bug fix (non-breaking change fixing an issue)
- [ ] New feature (gameplay mechanic, reality, case, or UI enhancement)
- [ ] Fly.io Sprite Agent / Connector improvement
- [ ] Documentation / Community health update

## Verification Checklist
- [ ] `npm run typecheck` passes with 0 errors
- [ ] `npm --prefix services/sprite-agent run typecheck` passes with 0 errors
- [ ] `npm run build` succeeds cleanly
- [ ] No raw API keys, `.env` files, or secrets included in the diff
- [ ] Private subject isolation (`subjectId` ownership checks) preserved
- [ ] Tested manually in browser (and/or `node scripts/verify-e2e.mjs`)

## Screenshots / Notes for Reviewers
Add before/after screenshots or key testing instructions here.
