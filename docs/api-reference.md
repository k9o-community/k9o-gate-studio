# Gate Studio API reference

Everything an operator or a caller can reach in Gate Studio: one function, one route, the Console messages the editor sends, the settings of the six flows, the grants and the errors. This page is for integrators and operators.

## Contents

1. [Functions](#1-functions)
2. [Routes and webhooks](#2-routes-and-webhooks)
3. [Settings](#3-settings)
4. [Errors](#4-errors)

Gate Studio declares no tables, no schedules and no hooks, and writes no events of its own.

Placeholders: `<gateway-url>` is the gateway address, `<project-slug>` the project's slug, `<operator-token>` a signed-in operator's token.

## 1. Functions

### `bff`

The host function behind the extension's one route. It receives each forwarded request, checks the method and the operator, lists the project's identity providers and returns six fields per provider.

| | |
|---|---|
| Called by | operator (the social flow editor, or a direct caller with an operator token) |
| Needs | the extension's `identities.read` grant on `*`; `PROJECT_MEMBER` or above for the caller; the project it acts in is the one in the route |
| Idempotent | yes, it only reads |
| Limits | 100 providers a page, at most 20 pages (2000 providers) per call |
| Runtime | Bun, sandbox tier |

**Errors**: see `GET /identity-providers` below.

## 2. Routes and webhooks

### `GET /identity-providers`

Lists the project's end-user identity providers.

| | |
|---|---|
| Address | `<gateway-url>/@<project-slug>/extensions/gate-studio/api/gate-studio/identity-providers` |
| Method | `GET` |
| Auth | operator session token in the `Authorization` header. A personal access token or a service token gets 403 `principal_not_admitted`. |
| Called by | operator |
| Needs | `PROJECT_MEMBER` or above on the project |
| Idempotent | yes |
| Limits | 2000 providers (20 pages of 100) |

**Input**

No query parameters and no body.

**Output** (status 200)

| Field | Type | Notes |
|---|---|---|
| `providers` | array of object | One entry per identity provider. An empty array when the project has none. |
| `providers[].id` | string | The provider configuration's id |
| `providers[].providerType` | string | The provider kind, for example `google`, `github`, `oidc`, `saml` |
| `providers[].displayName` | string | The name the operator gave the provider |
| `providers[].enabled` | boolean | Whether the provider is enabled |
| `providers[].tierGating` | string | The provider's tier-gating value as the platform returns it |
| `providers[].redirectUri` | string | The callback address the platform returns for the provider, to register at the provider. `not-applicable` for a directory or SCIM provider |

The response carries no client id, secret handle or directory-sync field.

**Errors**

| Code | Status | When | What to do |
|---|---|---|---|
| `GATE_STUDIO_METHOD_NOT_ALLOWED` | 405 | The method is not `GET` | Send `GET` |
| `GATE_STUDIO_NO_OPERATOR` | 401 | The dispatch carries no verified operator | Send the request with an operator session token |
| `principal_not_admitted` | 403 | The caller is a personal access token or a service token | Call with an operator session |
| the platform's own code, unchanged | 502 | The platform refused the extension's call, for example because the grant or the binding is absent | Read the `code` and `message`; install or re-grant the extension in the project |
| `GATE_STUDIO_PLATFORM_UNREACHABLE` | 502 | The platform call failed for any other reason | Retry; the message is fixed and carries no internal detail |

**Example**

The call needs an operator with `PROJECT_MEMBER` or above.

`snippets/illustrative/list-identity-providers.ts`

Illustrative: shows the shape of the call. Replace the placeholders for your project.

```ts
import { createClient, KError } from "@k9o/core";

// The route accepts an operator session only, so the credential is the signed-in operator's token.
const k9o = createClient({
  baseUrl: "<gateway-url>",
  projectSlug: "<project-slug>",
  apiKey: process.env.K9O_OPERATOR_TOKEN,
});
const gateStudio = k9o.extensions.get("gate-studio");

try {
  // List the project's end-user identity providers through the Gate Studio function.
  const { providers } = await gateStudio.identityProviders.list({});
  for (const p of providers) {
    console.log(`${p.displayName} (${p.providerType}) ${p.enabled ? "enabled" : "disabled"}`);
  }
} catch (error) {
  // A refused call rejects with a KError, for example GATE_STUDIO_NO_OPERATOR, the platform's own
  // refusal code, or GATE_STUDIO_PLATFORM_UNREACHABLE.
  if (!(error instanceof KError)) throw error;
  console.log(`Gate Studio call refused: ${error.code}: ${error.message}`);
}
```

`snippets/illustrative/list-identity-providers.sh`

Illustrative: shows the shape of the call. Replace the placeholders for your project.

```sh
# Illustrative: shows the shape of the call. Replace the placeholders for your project.

# List the project's end-user identity providers through the Gate Studio function.
curl -X GET "<gateway-url>/@<project-slug>/extensions/gate-studio/api/gate-studio/identity-providers" \
  -H "Authorization: Bearer <operator-token>"
```

### Console messages

The editor runs in a frame and sends messages to the Console. The Console forwards each one under the operator's permissions and attaches the credentials the call needs.

| Message | Timeout | Carries | Answer |
|---|---|---|---|
| `gate-studio:mutation.update` | 30 s | `flowId` (string), `fieldPath` (string), `value` (any), `target` (`config` or `branding`; a `branding.<field>` path is sent as `<field>` with `target` `branding`) | `status` 200 (saved), 202 (held for approval, with a `changeId`), 400, 502 or 503 (with a `code`), or another status |
| `gate-studio:gate.read` | 15 s | `path`: `integration` or `factor-delivery` | `outcome` `done` with `data`, or `refused` or `failed` with a `code` |
| `gate-studio:test.session.start` | 30 s | see below | see below |
| `gate-studio:test.session.submit` | 30 s | see below | see below |
| `gate-studio:test.session.abandon` | 30 s | see below | see below |

**`gate.read`.** The Console supplies the project; the editor names only the path.

| Path | Used by | Data |
|---|---|---|
| `integration` | The sign-in flow's "Hosted page" step | `signInUrl`, `origin` and `snippet`, each a string, shown with a Copy button |
| `factor-delivery` | The MFA flow's "Delivery" step | `email` and `sms`, each with `available` (boolean) and `reason` (string or null); `sms` also has `provider` |

A `reason` is shown in words:

| `reason` | Shown as |
|---|---|
| `mail_relay_not_configured` | No mail relay is set up for this project. |
| `identity_route_off` | The platform's sign-in messaging route is off. |
| `no_provider` | No text-message provider is installed. |
| `provider_unpublished` | The text-message provider is not a published release. |
| `credential_not_set` | The provider has no credential yet. |
| `credential_needs_reentry` | The provider's credential has to be entered again. |
| `no_countries` | No countries are allowed for text messages. |

Any other `reason` is shown as it is. A `refused` or `failed` answer shows its `code`: "The hosted page's address could not be loaded (<code>)" or "This could not be loaded (<code>)". A bridge that does not answer shows the code `bridge_unavailable`.

**Test session messages.** A sign-in flow's Test panel is the only caller.

| Message | Input | Output |
|---|---|---|
| `gate-studio:test.session.start` | `flowType` (string, the flow type in snake case, for example `sign_in`), `flowDraftRef` (string, the draft flow's id), `flowId` (string, the same draft id; the Console relays it so the test is bound to that draft) | `flowTestId` (string), `sandboxTokenExp` (ISO 8601 timestamp), `flowType` (string), `firstStep` (step) |
| `gate-studio:test.session.submit` | `flowTestId` (string), `step` (string, the step id), `input` (object keyed by field name), `checkRealAccount` (boolean, optional; sent as `true` only when the operator ticks "Also check a real account", at the top level beside `input`) | `flowTestId` (string), `step` (string), `outcome` (`advanced`, `completed` or `rejected`), `nextStep` (step or null), `diagnostics` (string, optional), `credentialCheck` (`not_run`, `verified` or `failed`, optional), `credentialCheckReason` (string, present only when `credentialCheck` is `failed`) |
| `gate-studio:test.session.abandon` | `flowTestId` (string), `reason` (`user_abandoned`, `session_expired` or `flow_republished`) | `flowTestId` (string), `status` (`aborted` or `expired`), `sandboxTokenInvalidated` (boolean) |

The sandbox token stays with the Console and is not sent to the editor. A step is an object with `step` (string), `prompt` (string, optional), `terminal` (boolean) and `fields`, an array of `name`, `label`, `kind` (`text`, `email`, `password`, `otp`, `select`, `checkbox` or `hidden`), `required` (boolean) and, for `select`, `options` (array of `value` and `label`).

The test checks the draft's own rules: required fields are present, the password meets the policy and the sign-up path is enabled. The draft test does not itself check that an end user exists or that a password is correct. The panel shows "Test passed" only when `submit` answers `outcome: "completed"`. It sends `abandon` with `user_abandoned` when the editor closes during a session. Gate records each message in the audit trail as `data.read.auth.test_session.started`, `.submitted` and `.abandoned`.

**Real-account check.** `checkRealAccount: true` asks Gate to also check the typed email and password against a real user of the project. It runs only for a sign-in test, on the password method, when the draft accepted the attempt; otherwise `credentialCheck` is `not_run`. It never changes `outcome`, the test result or publishing, and it does not sign anyone in. `verified` means the password matched a real user, not that the person can sign in: a second step may still apply. The panel shows nothing for `not_run`, and shows "The real-account check is not available for this project." when it asked and the answer has no `credentialCheck`.

| `credentialCheckReason` | Meaning | The panel reads |
|---|---|---|
| `unknown_user_or_wrong_password` | No user of the project matched the email and password | "The email and password did not match a user of this project." |
| `locked_or_rate_limited` | The account is locked or the check is rate limited | "Too many attempts. Wait before checking again." |
| `password_sign_in_not_enabled` | The project has password sign-in turned off | "Password sign-in is not turned on for this project." |
| `unavailable` | The check could not run | "Check unavailable. Try again shortly." |

A `submit` that asked for the check can answer an error. Status 403 with the reason `human_session_required` (the test was not started from a person's own signed-in session) shows "Start the test from your own signed-in session to check a real account."; any other 403 shows "Your session can't run this check." Status 500 shows "Check unavailable. Try again shortly." In each case the notice appears beside the checkbox, the test keeps running, the typed values stay, and the panel does not mark the test as failed.

## 3. Settings

Every flow setting is saved to the draft flow when the operator changes it: a text or number field on blur or Enter, a checkbox or a select at once. A setting that holds several values (`enabledMethods`, `enabledPaths`, `requiredMethods`, `providers`) is saved as the whole list. End users see a saved setting when the flow is published from the Console. Only an operator with write permission on the flow can change a setting, and a change takes effect for end users on publish.

"Create your first flow" writes the seeded values one setting at a time, without a `flowType` key. The seeded values are in the README under [Install and configure](README.md#seeded-values).

### Sign in

| Setting | Type | Default | Rule |
|---|---|---|---|
| `enabledMethods` | array of string | `["password"]` | 1 or more of `password`, `magic_link`, `otp`, `oidc`, `saml`, `active_directory`. Unticking the last one asks for confirmation. |
| `sessionTtlSeconds` | integer or null | empty (null): inherits the project default | 3600 to 31536000, in seconds. Optional. |
| `accessTokenTtlSeconds` | integer or null | empty (null): inherits the project default | 300 to 3600, in seconds. Optional. |

The sign-in editor's steps are Ways to sign in, Sessions, Hosted page and Branding.

### Sign up

| Setting | Type | Default | Rule |
|---|---|---|---|
| `enabledPaths` | array of string | `["EMAIL_PASSWORD"]` | 1 or more of `EMAIL_PASSWORD` ("Email and password"), `MAGIC_LINK` ("Email sign-in link"), `OTP` ("One-time code"), `IDP` ("Single sign-on or social provider") |
| `emailVerificationRequired` | boolean | true | New accounts confirm their email address before signing in |
| `allowPublicSignup` | boolean | false | When false, accounts come by invitation or from the admin side |
| `jitProvisioning` | boolean | false | A first sign-in through a connected provider creates the account |

### Passkey

| Setting | Type | Default | Rule |
|---|---|---|---|
| `attestation` | string | `none` | `none`, `indirect` or `direct` |
| `residentKey` | string | `preferred` | `required`, `preferred` or `discouraged` |
| `userVerification` | string | `preferred` | `required`, `preferred` or `discouraged` |
| `autoFill` | boolean | false | Offers saved passkeys in the sign-in field. The editor shows it only while `residentKey` is not `discouraged`; a stored `true` with `discouraged` is invalid. |

### Social

| Setting | Type | Default | Rule |
|---|---|---|---|
| `providers` | array of string | `[]` | Provider kind slugs, each matching `^[a-z][a-z0-9_]*$`, no duplicates. Never provider configuration objects. At sign-in the page offers the slugs that match an enabled provider of the project. |

The social flow has no other setting. Its steps are Sign-in providers and Branding.

### MFA enforcement

| Setting | Type | Default | Rule |
|---|---|---|---|
| `requiredMethods` | array of string | `["totp"]` | 1 or more of `totp`, `webauthn` |
| `gracePeriodDays` | number | 7 | Greater than 0, in days |
| `recoveryCodesCount` | integer | 10 | 1 or more |

The MFA editor's steps are Second step, Delivery, Rollout and Branding.

### LDAP bridge

The LDAP bridge has no defaults.

| Setting | Type | Default | Rule |
|---|---|---|---|
| `providerType` | string | none | `ACTIVE_DIRECTORY` or `LDAP` |
| `url` | string | none | Required, non-empty, for example `ldaps://<directory-host>` |
| `startTls` | boolean | none | Required. Must be true when `url` starts with `ldap://`; plaintext LDAP without StartTLS is rejected. |
| `searchBase` | string | none | Required, non-empty |
| `userFilter` | string | none | Required, non-empty |
| `bindDn` | string | none | Required, non-empty. The service account. |
| `bindSecretRef` | string | none | Required, non-empty. The name of the Vault secret that holds the service account's password, typed into the field. |

The flow also stores an attribute map and group sync settings, which a valid flow must hold and the editor does not edit.

### Branding (every flow)

| Setting | Type | Default | Rule |
|---|---|---|---|
| `displayName` | string | empty | 1 line, up to 256 characters |
| `logoUrl` | string | empty | The address of an image. The preview loads it in the operator's browser, and shows a placeholder logo while it is empty or fails to load. |
| `headerText` | string | empty | 1 line, up to 256 characters |
| `subheaderText` | string | empty | 1 line, up to 256 characters |
| `ctaLabel` | string | empty | 1 line, up to 256 characters |
| `accentColor` | string | empty | A CSS colour, for example `#1A66FF`. The colour swatch saves a pick when the picker closes. |

Branding settings are saved with `target` `branding`. The four text settings are normalised to Unicode NFC. The editor refuses a value with a control character or an invisible formatting character, and does not strip it. The zero-width joiner (U+200D) and the zero-width non-joiner (U+200C) are allowed, because names in some scripts and emoji sequences need them. Clearing a text setting to empty is accepted.

### Grants

The extension's manifest declares these grants.

| Grant | Qualifier | Why |
|---|---|---|
| `authFlows.read` | `sign_in`, `sign_up`, `passkey`, `social`, `mfa_enforcement`, `ldap_bridge` | Read the flows the editor shows |
| `identities.read` | `*` | List identity providers for the social flow |

## 4. Errors

| Code | Status | Where | When | What to do |
|---|---|---|---|---|
| `GATE_STUDIO_LOGIN_FLOW_NOT_TESTED` | 412 | The Console's publish of a sign-in flow | No test of the current draft has passed. The Console tells the editor, and the Test panel shows "Run a test first: this flow can only be published after a test passes." | Complete a test in "Test this flow", then publish |
| `GATE_STUDIO_TEST_SESSION_SANDBOX_FAILED` | 503 | The Test panel | A start or submit call failed without an answer code, or timed out after 30 s. The panel shows "Test sandbox unavailable. Try again shortly — this does not affect your live flow." | Press "Run again" |
| `GATE_STUDIO_LDAP_BRIDGE_CONNECTION_UNREACHABLE` | 503 | A save in the LDAP editor | The gateway kept the change and could not reach the directory. A banner above the form reads "LDAP server unreachable — check host/port and firewall rules. Config saved; sync paused until reachable." and stays until you choose "Dismiss". The field keeps the value you typed. A 503 with any other code puts the old value back and shows "Connection error: <code>". | Check `url`, `startTls` and the network path to the directory |
| `GATE_STUDIO_SOCIAL_PROVIDER_OAUTH_HANDSHAKE_FAILED` | 502 | A tick in the social flow | The gateway checked the provider's sign-in setup and it failed. The tick goes back, and the row reads "This provider's sign-in setup failed its check. Fix it on the Identity providers page, then tick it again." | Correct the provider on the Identity providers page, then tick it again |
| `GATE_STUDIO_TEST_SESSION_LIMIT_EXCEEDED` | 429 | The Test panel | The project has run more test sessions than its limit allows. The panel shows "Rate limit reached. Wait a moment before running another test." | Wait, then press "Run again" |
| `GATE_STUDIO_FLOW_PREVIEW_RENDER_FAILED` | 500 | The preview | The preview raised an error while drawing the page. The code and the error's text appear in the preview, and saving is not blocked. | Read the text in the preview and correct the setting it names |
| `GATE_STUDIO_METHOD_NOT_ALLOWED` | 405 | `GET /identity-providers` | The method is not `GET` | Send `GET` |
| `GATE_STUDIO_NO_OPERATOR` | 401 | `GET /identity-providers` | The request carries no verified operator | Send an operator token |
| `principal_not_admitted` | 403 | `GET /identity-providers` | The caller is a personal access token or a service token | Call with an operator session |
| `GATE_STUDIO_PLATFORM_UNREACHABLE` | 502 | `GET /identity-providers` | The platform call failed for a reason other than a refusal | Retry |

The Test panel also maps two codes the Console can return: `test_session_expired` shows "The test session ended after 15 minutes. Start the test again." and `test_session_token_missing` shows "The test session was lost. Start the test again." Press "Run again" for either. Any other code from a test call shows "Test error:" with the call's message.

**Saves.** Each save answer is handled by status:

| Status | Result |
|---|---|
| 200 | The field keeps the value and unlocks |
| 202 | A Maker-Checker policy holds the change. The field locks with a pending mark. On approval it unlocks and keeps the value; on rejection it shows its last accepted value and a notice reads "The change was rejected by an approver". |
| 400 | The field goes back and shows "Validation error: <code>" beside it |
| 502 or 503 | The field goes back, unless the case above says the change was kept |
| 403 | The field goes back and a notice reads "Requires approval authority" (code `POLICY_AUTHORING_AUTHORITY_INSUFFICIENT`) or "Permission denied" |
| any other status | The field goes back and a notice reads "Could not save this change (error N)", where N is the status |

A save that fails with no answer shows the notice "Update failed".
