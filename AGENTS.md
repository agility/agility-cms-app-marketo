# Marketo Forms — Agility CMS app

A custom field that picks an Adobe Marketo Engage form. Read `README.md` first —
it covers the Marketo-side setup, the stored value format and the local host.

## The things that bite

- **Marketo answers 200 OK when a call fails.** The real outcome is in
  `success` and `errors[]`. Checking `response.ok` alone turns a quota breach or
  a permissions problem into an empty form list. Every read goes through
  `unwrap()` in `lib/marketo-client.ts`.
- **The forms embed host is not the REST host.** `mktoweb.com` (or a custom
  landing-page domain) versus `mktorest.com`. They are separate config values
  because the second cannot be derived from the first.
- **The client secret reaches the browser.** Agility hands config values to the
  app iframe. The proxy exists so the *access token* does not, and the setup
  docs specify a read-only-assets role. Do not "simplify" by moving the Marketo
  call client-side — it would not work anyway, Marketo sends no CORS headers.
- **The field `name` in `public/.well-known/agility-app.json` is permanent.** It
  is the route segment *and* the identifier stored against every content model
  using the field. Renaming it orphans live fields.
- **The manifest key is `__sdkVersion`,** with the underscores. That is what
  `AppJson` in `agility-cms-manager-app-react` declares.
- **There is no CMS in the loop locally.** Use `/dev-host` (dev only) to drive
  the field; a field opened directly never finishes initializing, by design.
- **The SDK's dispatcher does `data.arg || data.error`.** Anything falsy sent
  back through an operation arrives as an error. Cross the modal boundary with
  objects, never bare strings.
- **Don't add a field listener for the field's own value.** `useAgilityAppSDK`
  already registers one; a second subscription double-fires every edit. Use the
  hook's `fieldValue`, via `lib/agility-field.ts`.
- **The app is greyscale on purpose.** No accent colour anywhere: it sits inside
  Agility's own UI and should not compete with it or clash with a future version
  of it. State is carried by fill, weight and a left rule. The one exception is
  `public/icon.svg`, the Marketo mark.

## Verifying a change

`npm run build` and `npm run typecheck` are the only automated gates — there are
no tests. Drive anything touching field behaviour through `/dev-host` in a
browser before calling it done.

## Related repos

- `agility-cms-app-sdk` — the client half of the protocol.
- `agility-cms-manager-app-react` — the host half.
  `src/hooks/iframes/useAppSurfaceMessages.ts` is the real contract.
- `agility-cms-app-picker-fields` — the app this one's structure follows.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
