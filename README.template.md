# Your App Name

A short sentence describing what this product does and who it's for.

![CI](https://img.shields.io/github/actions/workflow/status/IQKV/YOUR-REPO/ci.yml?label=CI)
![License](https://img.shields.io/github/license/IQKV/YOUR-REPO)

---

## What this is

<!-- Describe the purpose of this application, the users it serves, and the problem it solves. -->

---

## What users can do

### Sign-in & identity

Users sign in with email and password through a two-step flow: credentials are verified
first, then the user selects which workspace to enter. Single-tenant deployments skip the
workspace picker entirely. OAuth2 social login (Google, GitHub, Microsoft) and enterprise
SSO via tenant-configured OIDC are both supported. Users can link and unlink social
providers from their account at any time.

New users register through self-service sign-up, which creates their account and provisions
a new tenant organization. The app polls provisioning status and brings the user straight
into their workspace once it's ready.

Forgotten passwords are recovered by email. Email addresses are verified by a tokenized
link. Magic link (passwordless) sign-in is available as a feature-flagged option.

### Workspace & team

After sign-in, users land on the workspace dashboard. Workspace owners can invite new
members by email, see pending invitations, revoke them before they're accepted, and manage
existing member roles. Owners can also ban or unban members and transfer workspace ownership.

### Account

Every user can view and edit their profile, change their password, and manage connected
social accounts from the account settings screen.

### Billing

The billing section gives workspace members a view of their current subscription, the
available plan catalog, and billing contact information. Workspace owners can open the
billing portal (Stripe or Lemon Squeezy), update billing details, view refund history,
and inspect webhook logs for integration troubleshooting.

Plan-based feature access is enforced throughout the app: features and quotas are
controlled by the active subscription entitlements returned from the billing service,
with no UI code change required when new features are added to a plan.

### Notifications

Users receive in-app notifications delivered over WebSocket. A notification bell in the
navigation shows the unread count and links to the full notification list.

### Ask AI

A right-side AI assistant drawer is accessible from every authenticated page via the
topbar button or the Ctrl+K command bar. The assistant is context-aware — each page can
register its own suggestion cards and route AI calls to a specialised endpoint. Chat
history is managed silently without any session management visible to the user.

### Command bar

A floating bottom-center pill provides a Ctrl+K spotlight for quick navigation and
page-level create actions, alongside a toggle for the AI assistant. Pages register their
own create actions; the bar can be hidden on specific routes entirely.

---

## Feature status

| Feature                       | Status  | Notes                                        |
| ----------------------------- | ------- | -------------------------------------------- |
| Sign-in with tenant discovery | Done    | Two-step credentials → workspace picker      |
| OAuth2 / OIDC social sign-in  | Done    | Google, GitHub, Microsoft                    |
| Enterprise SSO                | Done    | Tenant-configured OIDC                       |
| Self-service sign-up          | Done    | Creates account + tenant                     |
| Forgot / reset password       | Done    |                                              |
| Email verification            | Done    |                                              |
| Magic link sign-in            | Done    | Feature-flagged                              |
| Accept invitation             | Done    | New and existing users                       |
| Dashboard                     | Done    |                                              |
| Team management               | Done    | Invite, roles, ban/unban, transfer ownership |
| Account settings              | Done    | Profile, password, connected accounts        |
| Billing & subscriptions       | Done    | Stripe and Lemon Squeezy                     |
| Plan-based feature access     | Done    | Entitlements API integration                 |
| Webhook logs                  | Done    |                                              |
| Notifications                 | Done    | In-app + WebSocket                           |
| Ask AI drawer                 | Done    | Context-aware, per-page endpoints            |
| Command bar                   | Done    | Ctrl+K spotlight + AI toggle                 |
| <!-- Next area -->            | Planned |                                              |

---

## Deploying this for a new project

This repository is a GitHub template. Click **Use this template**, name your new repo,
and the first push will automatically clean up template scaffolding and promote this file
to `README.md`.

After that, the things that need updating for your project:

1. The repo URL in Quick Start (`IQKV/YOUR-REPO` → your repo)
2. `VITE_API_SERVER_URL` in `.env.local` pointing at your API gateway
3. `VITE_ROLLOUT_MODE` — `MULTI_TENANT` (default) or `SINGLE_TENANT`
4. `VITE_PAYMENT_GATEWAY_TYPE` — `STRIPE` (default) or `LEMON_SQUEEZY`

For everything else — setup, scripts, environment variables, architecture — see the
[developer README](README.boilerplate.md) that the template workflow preserved alongside
this file.

---

## License

MIT — see [LICENSE](LICENSE).

## Contributing

[Contributing Guidelines](.github/CONTRIBUTING.md) · [Code of Conduct](.github/CODE_OF_CONDUCT.md)
