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
- Restaurant orders are created only through `place_food_order`, which validates inputs and uses database menu prices; never let browsers set stored prices or totals. Ingredient inventory is managed independently, not automatically consumed by orders.
- Admin access = row in `user_roles` with role `admin`; the first account ever created becomes admin via trigger. RLS enforces this on restaurant operational tables, the `/admin` UI check is only cosmetic.
- Guest cart lives in browser localStorage; customer accounts are optional and never grant administrator privileges.
- Public menu reads use a publishable server function for SSR; admin CRUD uses the authenticated browser client with role-enforced RLS.
- Shared semantic theme tokens style both customer pages and the protected admin shell; management sections use typed configuration to share validated forms.
- Dashboard and reports share sales calculations using created_at in Asia/Karachi, normalized paid statuses, numeric totals and cancelled-order exclusion; payment edits refresh the shared paginated orders cache to keep every sales surface consistent.
