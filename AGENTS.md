<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep each playable Part's movement, NPC conversations, and portrait overlays together in its own canvas component; Part 1 uses the existing mansion map and Part 3 uses the Stardust Crusaders campaign.
- Render Jonathan from the four-frame transparent sprite sheet derived from the supplied reference; this preserves each facing direction without changing map collisions.
