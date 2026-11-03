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

## Architecture rules
- Orders are created only through the `place_order` database function: it re-validates fields, uses database prices, and reduces stock atomically, so the browser can never set prices or totals.
- Admin access = row in `user_roles` with role `admin`; the first account ever created becomes admin via trigger. RLS enforces this on products/orders, the `/admin` UI check is only cosmetic.
- Cart lives in browser localStorage (shoppers have no accounts).
