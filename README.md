# Marketo Forms — an Agility CMS app

A custom field that lets an editor pick an Adobe Marketo Engage form from inside
a content form, instead of pasting a form ID copied out of Marketo.

The field stores everything the front end needs to embed the form, so a site
consuming it needs no Marketo configuration of its own.

## What it provides

| Surface | Route | What it is |
| --- | --- | --- |
| `marketo-form` field | `/fields/marketo-form` | The field itself: shows the chosen form, opens the browser |
| `marketo-form-browser` modal | `/modals/marketo-form-browser` | Search and pick from the account's forms |
| Forms proxy | `POST /api/marketo/forms` | Server-side token exchange and paged form list |

## Why there is a proxy

The Marketo REST API sends no CORS headers, and getting a token needs the client
secret. So the browser cannot call Marketo directly and the app carries a small
server half. Credentials go in the POST body rather than the query string, and
the access token it mints is never returned to the browser.

### The security trade to be aware of

Agility delivers app config values to the app's iframe, which means the client
secret is readable in devtools by anyone who can open a content item in that
instance. That is a property of the SDK, not of this app.

Mitigate it the way Marketo intends: create a LaunchPoint service whose role has
**Access API → Read-Only Assets** and nothing else. That credential can list
forms and do nothing else — it cannot read leads, send email or write.

The proxy also refuses to call any host that is not `*.mktorest.com`, so it
cannot be used as an open request forwarder. Add sandbox or vanity hosts to
`MARKETO_ALLOWED_HOSTS`.

## Setting up Marketo

1. **Role.** Admin → Users & Roles → Roles → New Role. Grant only
   *Access API → Read-Only Assets*.
2. **API-only user.** Admin → Users & Roles → Invite New User. Tick
   *API Only* and give it the role above.
3. **LaunchPoint service.** Admin → Integration → LaunchPoint → New Service,
   type *Custom*, pointed at that user. *View Details* gives you the **Client ID**
   and **Client secret**.
4. **Endpoints.** Admin → Integration → Web Services has the **REST endpoint**
   (`https://123-ABC-456.mktorest.com/rest`) and your **Munchkin ID**.
5. **Forms embed base URL.** Open any form in Marketo and look at its embed
   code. The host inside `MktoForms2.loadForm(...)` is the value — usually
   `//123-ABC-456.mktoweb.com`, but it differs by pod and by custom
   landing-page domain. It is **not** the REST host, which is why the app asks
   for it separately rather than deriving it.

## Deploying and registering the app

```bash
npm install
npm run build
vercel deploy --prod      # or anywhere else that runs Next.js
```

Then register it in Agility: **Org settings → Apps → New App**, pointed at the
deployment URL. Agility reads `/.well-known/agility-app.json` from there to
discover the field.

**Icon.** Agility does not read an icon from the manifest — the Manager App
renders the `IconURL` on the app registration record and falls back to coloured
initials when it is blank. Paste `https://<your-deployment>/icon.svg` into the
Icon URL box.

Finally, install it per instance from **Settings → Apps**, and fill in the five
config values.

## Using it

1. Add a field to any content model or component: field type **Custom Field**,
   custom field type **Marketo Form**.
2. An editor clicks *Choose a Marketo form*, searches by name, description or ID,
   and picks one.
3. Render it. `examples/MarketoForm.tsx` is a drop-in React component:

```tsx
const form = JSON.parse(fields.marketoForm || "null")
return form ? <MarketoForm {...form} /> : null
```

### The stored value

```json
{
  "formId": 1003,
  "name": "Demo Request",
  "status": "approved",
  "munchkinId": "123-ABC-456",
  "formsBaseUrl": "//123-ABC-456.mktoweb.com",
  "selectedAt": "2026-09-22T15:04:00.000Z"
}
```

The embed settings are denormalised into the value on purpose: a front end that
only had `formId` would need the Munchkin ID and forms host from its own
environment, so every consuming site would have to be configured twice. The
cost is that values saved before a Marketo migration keep the old host — the
field flags this when the stored settings no longer match the app config.

## Developing without a Marketo account

There is no free Marketo developer edition. A sandbox comes with a contract, or
with acceptance into the Adobe partner program. So the app ships fixtures:

```bash
cp .env.example .env.local     # keeps MARKETO_MOCK=1
npm install
npm run dev                    # http://localhost:3070/dev-host
```

`/dev-host` is a stand-in for the Agility Manager App — it implements the host
half of the postMessage protocol, so the field and the modal can be driven with
no CMS, no deployment and no install. It also exposes the five config values, so
the not-configured state is one edit away.

With `MARKETO_MOCK=1` the proxy serves `lib/marketo-mock.ts` and never calls
Marketo. Everything except the token exchange is real. When credentials do turn
up, drop the flag and only that last step is unproven.

## Verifying a change

```bash
npm run typecheck
npm run build
```

There are no tests. Anything touching field behaviour should be driven through
`/dev-host` in a browser before it is called done.

## Notes

- The Marketo mark in `public/icon.svg` comes from
  [simple-icons](https://simpleicons.org) (CC0). The mark itself is Adobe's
  trademark, used to identify what the integration connects to.
- Marketo stopped accepting `access_token` as a query parameter on
  31 August 2026. This app uses the `Authorization: Bearer` header.

## License

MIT — see [LICENSE](LICENSE).
