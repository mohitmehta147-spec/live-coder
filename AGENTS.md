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

- Keep the Meta Pixel ID in the existing site-settings store with a dedicated admin tab, separate from tag activation, because health-related page data requires eligibility and consent review first.
- Route every order-creation path through the shared transaction-safe stock reservation helper so parallel checkout entry points cannot oversell inventory.
- Keep Hostinger prerender diagnostics as a guarded build script that exposes swallowed page errors, because the plugin's task queue otherwise hides the cause.
