# Gate Studio

Gate Studio is the Console editor for a project's Gate sign-in and sign-up flows. An operator opens a flow, changes its settings, sees the end-user page change beside the settings, and every change is saved as it is made. It reads the project's identity providers through one function, `bff`, so the social flow can list the providers the project already has.

This page is for evaluators and integrators. The [usage guide](usage-guide.md) covers the tasks, and the [API reference](api-reference.md) lists every setting, route and error.

## Contents

1. [Quick start](#1-quick-start)
2. [What it does and does not do](#2-what-it-does-and-does-not-do)
3. [Requirements](#3-requirements)
4. [Install and configure](#4-install-and-configure)
5. [Troubleshooting](#5-troubleshooting)
6. [What it stores and where it sends data](#6-what-it-stores-and-where-it-sends-data)
7. [Limits](#7-limits)
8. [Placeholders](#8-placeholders)
9. [Where to go next](#9-where-to-go-next)

## 1. Quick start

1. Install Gate Studio in the project from the Console's extension catalogue. [Requirements](#3-requirements) lists the grants it needs.
2. Open a sign-in flow of the project from the Console's identity area. [Install and configure](#4-install-and-configure) lists every setting.
3. If the editor shows "No auth flows configured", press "Create your first flow". The flow now holds the sign-in values listed under [Seeded values](#seeded-values).
4. In the "Ways to sign in" step, tick "Email sign-in link". The change is saved when the box changes.
5. Scroll to "Test this flow", press "Start test", fill each step and press "Submit step". When the test completes, the panel reads "Test passed: the draft accepted this attempt. This flow can be published."
6. Publish the flow from the Console.

To read the project's identity providers from your own code, install the Platform SDK with `npm install @k9o/core` and call the extension's `bff` function. The call needs a signed-in operator with `PROJECT_MEMBER` or above. An extension route is called with an operator session only. A personal access token or a service token gets 403 `principal_not_admitted`.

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

The call returns `providers`, one entry per identity provider with `id` (string), `providerType` (string), `displayName` (string), `enabled` (boolean), `tierGating` (string) and `redirectUri` (string). The curl form above makes the same call. The [usage guide](usage-guide.md) covers the editing tasks.

If a Maker-Checker policy holds a change for approval, the field stays locked with a pending mark until the approver answers. An approval keeps the new value and a rejection puts the old value back, with the notice "The change was rejected by an approver".

## 2. What it does and does not do

It does:

- Edit six kinds of flow: sign in, sign up, passkey, social, multi-factor (MFA) enforcement and LDAP bridge.
- Show a live preview of the end-user page beside the settings, in a desktop layout and a 375 px mobile layout.
- Save each setting as the operator changes it, through the Console, under the operator's own permissions.
- Follow a change that a Maker-Checker policy holds for approval, and unlock or revert the field when the approver answers.
- List the project's identity providers in the social flow, one row per provider kind with its state, so the operator ticks the ones that apply.
- Show, read only, the project's hosted sign-in page address (sign-in flow) and whether the project can send codes by email or text message (MFA flow).
- Run a sandbox test of a sign-in flow, step by step. The test checks the draft's own rules: required fields are present, the password meets the policy and the sign-up path is enabled.
- Offer an optional real-account check on a password step of the sign-in test: it checks the typed email and password against a real user of the project and reports whether the password matched.

It does not:

- Check, in the draft test itself, that an end user exists or that a password is correct. The sandbox test checks only the draft's own rules. The optional real-account check verifies a password and does not sign the person in.
- Publish a flow, roll one back or hold the publish history. The Console owns publish and revert.
- Create, edit, test or delete an identity provider, and it does not hold a provider's client secret. Those are Console actions under the operator's own scope.
- Hold an LDAP bind password. The LDAP editor stores the name of a Vault secret and links to the Console page where the secret is managed.
- Edit the LDAP attribute map or the group sync settings. The editor covers the connection, the user search and the service account.
- Upload a logo. The branding step takes the address of an image that is already hosted.
- Offer codes by email or text message as a second step. The second step takes an authenticator app code or a security key or passkey.
- Create tables, schedules or events of its own. Flow settings live in the project's Gate flow record.
- Render the pages end users see. Gate renders them; the preview is an approximation of the same settings.

## 3. Requirements

| Need | Detail |
|---|---|
| Extension grants | `authFlows.read` on `sign_in`, `sign_up`, `passkey`, `social`, `mfa_enforcement`, `ldap_bridge`; `identities.read` on `*` (read only) |
| Role to reach the provider list | `PROJECT_MEMBER` or above on the project |
| Permission to change a flow | The operator's own write permission on the flow, held by the Console. An operator without it sees the editor read-only: fields are disabled, "Create your first flow" is refused and the Test panel is absent. |
| Console token set | Version 2.0.0 or later |
| Identity providers | Created beforehand in the Console under the project's identity providers, for the social flow to list them |
| Client package | `@k9o/core` 1.6.0 or later, to call the `bff` function from code. The editor needs no package. |
| Vault secret | LDAP flow only: the secret that holds the service account password |

## 4. Install and configure

Install Gate Studio from the Console's extension catalogue and approve the two grants in [Requirements](#3-requirements). The extension has no install-time settings. Everything is set per flow, in the flow's editor. The editor shows a flow's settings as a numbered wizard with Back and Next, and the last step reads "Every change is saved as you make it."

A text or number field saves when you leave it or press Enter. A checkbox or a select saves at once. A setting that holds several values is saved as the whole list. End users see a saved setting when the flow is published from the Console. A flow that holds only some of its settings opens with the missing ones shown at their seeded values; they are saved when you change them.

| Flow | Steps | What it controls |
|---|---|---|
| Sign in | Ways to sign in, Sessions, Hosted page, Branding | The methods end users may use, how long a sign-in lasts, and the hosted page's address |
| Sign up | Ways to sign up, Account rules, Branding | The paths for creating an account and the rules for new accounts |
| Passkey | Passkey settings, Branding | The WebAuthn options for creating and using a passkey |
| Social | Sign-in providers, Branding | Which of the project's identity providers the page offers |
| MFA enforcement | Second step, Delivery, Rollout, Branding | The second-step methods, the grace period and the number of recovery codes |
| LDAP bridge | Directory connection, Finding users, Service account, Branding | The directory address, where users are found and the service account |

### Sign in

| Setting | Type | Default | Range | What changes |
|---|---|---|---|---|
| `enabledMethods` | array of string | `["password"]` | 1 or more of `password`, `magic_link`, `otp`, `oidc`, `saml`, `active_directory` | The methods end users may use. Unticking the last one asks for confirmation. |
| `sessionTtlSeconds` | integer | empty: inherits the project default | 3600 to 31536000 s | How long an end user stays signed in |
| `accessTokenTtlSeconds` | integer | empty: inherits the project default | 300 to 3600 s | How long each access token works before it is renewed |

Clearing a lifetime field and leaving it saves an empty value, and the flow uses the project default.

### Sign up

| Setting | Type | Default | Range | What changes |
|---|---|---|---|---|
| `enabledPaths` | array of string | `["EMAIL_PASSWORD"]` | 1 or more of `EMAIL_PASSWORD`, `MAGIC_LINK`, `OTP`, `IDP` | The paths for creating an account: "Email and password", "Email sign-in link", "One-time code", "Single sign-on or social provider" |
| `emailVerificationRequired` | boolean | true | true or false | New accounts confirm their email address before signing in |
| `allowPublicSignup` | boolean | false | true or false | When false, accounts come by invitation or from the admin side |
| `jitProvisioning` | boolean | false | true or false | A first sign-in through a connected provider creates the account |

### Passkey

| Setting | Type | Default | Range | What changes |
|---|---|---|---|---|
| `attestation` | string | `none` | `none`, `indirect`, `direct` | Whether a device is asked to prove what kind of passkey it is |
| `residentKey` | string | `preferred` | `required`, `preferred`, `discouraged` | Whether the passkey is kept on the device, so people sign in without typing a username |
| `userVerification` | string | `preferred` | `required`, `preferred`, `discouraged` | Whether the device checks that its owner is present. Approvals that need a person present always require `required`, whatever is chosen here. |
| `autoFill` | boolean | false | true or false | Offers saved passkeys in the sign-in field. The editor shows the box only while `residentKey` is not `discouraged`; a stored `true` with `discouraged` is invalid. |

### Social

| Setting | Type | Default | Range | What changes |
|---|---|---|---|---|
| `providers` | array of string | `[]` | Provider kind slugs matching `^[a-z][a-z0-9_]*$`, no duplicates | The provider kinds the page offers. At sign-in the page offers the slugs that match an enabled provider of the project. |

### MFA enforcement

| Setting | Type | Default | Range | What changes |
|---|---|---|---|---|
| `requiredMethods` | array of string | `["totp"]` | 1 or more of `totp`, `webauthn` | The second-step methods: "Authenticator app code", "Security key or passkey" |
| `gracePeriodDays` | number | 7 | greater than 0, in days | How long people keep signing in before they must set up the second step |
| `recoveryCodesCount` | integer | 10 | 1 or more | The backup codes each person gets |

### LDAP bridge

The LDAP bridge has no seeded values.

| Setting | Type | Default | Range | What changes |
|---|---|---|---|---|
| `providerType` | string | none, required | `ACTIVE_DIRECTORY`, `LDAP` | The directory type |
| `url` | string | none, required | non-empty, for example `ldaps://<directory-host>` | The directory server address |
| `startTls` | boolean | none, required | must be true when `url` starts with `ldap://` | Encrypts a plain `ldap://` connection |
| `searchBase` | string | none, required | non-empty | Where in the directory to look for users |
| `userFilter` | string | none, required | non-empty | Which entries count as users |
| `bindDn` | string | none, required | non-empty | The service account that searches the directory |
| `bindSecretRef` | string | none, required | non-empty | The name of the Vault secret that holds the service account password |

### Branding (every flow)

| Setting | Type | Default | Range | What changes |
|---|---|---|---|---|
| `displayName`, `headerText`, `subheaderText`, `ctaLabel` | string | empty | 1 line, up to 256 characters | The name, heading, sub-heading and button label on the page |
| `logoUrl` | string | empty | the address of a hosted image | The logo. The preview shows a placeholder logo while it is empty or fails to load. |
| `accentColor` | string | empty | a CSS colour, for example `#1A66FF` | The accent colour. The swatch saves a pick when the picker closes. |

The four text settings are normalised to Unicode NFC. The editor refuses a value that holds a control character or an invisible formatting character, and does not strip it. The zero-width joiner (U+200D) and zero-width non-joiner (U+200C) are allowed.

### Seeded values

"Create your first flow" writes these values one setting at a time. The LDAP bridge has no button, because its connection settings are the author's own.

| Flow | Values written |
|---|---|
| Sign in | `enabledMethods` `["password"]`, `sessionTtlSeconds` 3600, `accessTokenTtlSeconds` 900 |
| Sign up | `enabledPaths` `["EMAIL_PASSWORD"]`, `emailVerificationRequired` true, `allowPublicSignup` false, `jitProvisioning` false |
| Passkey | `attestation` `none`, `residentKey` `preferred`, `userVerification` `preferred`, `autoFill` false |
| Social | `providers` `[]` |
| MFA enforcement | `requiredMethods` `["totp"]`, `gracePeriodDays` 7, `recoveryCodesCount` 10 |

If a Maker-Checker policy holds a write, the editor reads "Submitted for approval. The flow will appear here once it is approved." A failed write reads "Could not create the flow. Please try again."

## 5. Troubleshooting

| You see | Cause | Do this |
|---|---|---|
| A field goes back to its old value | The gateway refused the change, or a Maker-Checker approver rejected it | Read the message beside the field ("Validation error: <code>") or the notice, correct the value and change it again |
| The notice "Could not save this change (error N)" | The gateway answered a status the editor does not map | Change the value again. If it repeats, give the number N to the project's operator. |
| The notice "Permission denied" or "Requires approval authority" | The operator lacks write permission on the flow, or lacks authority to approve | Ask a project admin for the permission |
| A field stays locked with a pending mark | A Maker-Checker policy holds the change | Ask the approver. The field unlocks on their answer. |
| Fields are disabled and there is no Test panel | The operator has no write permission on the flow | Ask a project admin for write permission on the flow |
| A banner above the form lists `field: message` entries and the preview reads "Preview unavailable — fix validation errors" | The stored flow holds a value the editor's rules refuse | Correct each named field. The form is shown with the stored value marked on its field. An LDAP flow with missing settings shows the banner alone. |
| The social flow reads "Could not load the project's identity providers." | The provider list call failed | Reload the editor. Check the extension's grants and that the operator holds `PROJECT_MEMBER` or above. |
| The social flow reads "No identity providers are configured for this project yet." | The project has no identity provider | Create a provider in the Console, then reload the editor |
| A tick goes back and the row reads "This provider's sign-in setup failed its check." | The gateway checked the provider and the check failed | Correct the provider on the Identity providers page, then tick it again |
| "Rate limit reached. Wait a moment before running another test." | The project has run more test sessions than its limit allows | Wait, then press "Run again" |
| "Start the test from your own signed-in session to check a real account." | The real-account check was ticked, and the test was not started from a person's own signed-in session | Untick "Also check a real account" and submit again, or run the test from your own session. The test keeps running and your values stay. |
| "Your session can't run this check." | The real-account check was ticked and your session may not run it | Untick "Also check a real account" and submit again, or ask the project's operator |
| "Check unavailable. Try again shortly." | The real-account check could not run | Submit again, or untick the box to continue the test |
| "The real-account check is not available for this project." | The check was ticked and the answer carried no check result | Untick the box. The test result is not affected. |
| "Test sandbox unavailable. Try again shortly" | A test call failed or timed out after 30 s | Press "Run again". The live flow is not affected. |
| "The test session ended after 15 minutes. Start the test again." or "The test session was lost. Start the test again." | The session ended or its token was lost | Press "Run again" |
| "The test did not complete. Check the settings above and try again." | A step was rejected by the draft's own rules | Read the diagnostics shown, fix the settings or the typed values, press "Run again" |
| Publish answers 412 `GATE_STUDIO_LOGIN_FLOW_NOT_TESTED` | No test of the current draft has passed | Complete a test in "Test this flow", then publish again |
| "This change will lock out all users" | The box you unticked was the last enabled sign-in method | Choose "Cancel" to keep the method, or "Save anyway" |
| "The hosted page's address could not be loaded (<code>)" or "This could not be loaded (<code>)" | The Console refused or failed the read | Reload the editor. Give the code to the project's operator. |
| A banner reads "LDAP server unreachable" | The gateway kept the change and could not reach the directory | Check `url`, `startTls` and the network path, then choose "Dismiss" |
| A toast reads "Connection lost. Reconnecting…" | The editor lost its link to the Console | Wait. The editor reconnects and the preview returns. |
| The preview shows a placeholder logo | `logoUrl` is empty or the image did not load | Check the address opens in a browser |

## 6. What it stores and where it sends data

**Stored.** Gate Studio creates no table and holds no secret. The settings of a flow are stored by Gate in the flow record. The editor keeps no copy outside the browser tab that is open. The list of recent tests lives in that tab and is lost when it closes.

**Sent from the editor.** The editor runs in a frame inside the Console. It talks only to the Console, by message, and the Console forwards each call under the operator's permissions:

| Call | Goes to | Carries |
|---|---|---|
| `mutation.update` | The Gate flow update, through the Console | The flow id, the setting's path and its new value |
| `test.session.start`, `test.session.submit`, `test.session.abandon` | The Gate flow test service, through the Console | The flow type, the draft flow id (`flowId`), the values typed into the test steps, and `checkRealAccount` when the real-account check is ticked |
| `gate.read` | Two read-only Gate routes, through the Console: the hosted page address and factor delivery | The route's name only. The Console supplies the project. |
| `GET /identity-providers` | The `bff` function, through the Console | Nothing but the operator's own identity |

The test steps can hold an email and a password. Type test values, not a real user's.

**Loaded by the operator's browser.** The preview loads the `logoUrl` image from the address the operator typed. That request goes from the operator's browser to the image's host.

**The `bff` function.** It runs in the sandbox tier. It calls the platform's identity-provider list under the `identities.read` grant and returns six fields per provider: `id`, `providerType`, `displayName`, `enabled`, `tierGating` and `redirectUri`. It never returns a client id, a secret handle or a directory-sync field.

Gate Studio calls no vendor API. The editor talks only to the Console, and `bff` calls the platform's own identity-provider list.

Gate records each test message in the project's audit trail as `data.read.auth.test_session.started`, `.submitted` and `.abandoned`, without the typed values.

## 7. Limits

| Limit | Value |
|---|---|
| Branding text settings (`displayName`, `headerText`, `subheaderText`, `ctaLabel`) | 256 characters, one line |
| `sessionTtlSeconds` / `accessTokenTtlSeconds` | 3600 to 31536000 s / 300 to 3600 s |
| Providers listed by `GET /identity-providers` | 100 per page, 20 pages, 2000 providers |
| A save (`mutation.update`) | Times out after 30 s |
| A test session call (start, submit, abandon) | Times out after 30 s |
| A hosted page or factor delivery read, and the provider list call | Time out after 15 s |
| A test session | Ends after 15 minutes |
| "Recent tests" list in the Test panel | The last 10 runs of the open editor |

## 8. Placeholders

| Placeholder | Meaning | Where to find it |
|---|---|---|
| `<gateway-url>` | The address of the gateway for the organization | Your organization's administrator |
| `<project-slug>` | The project's slug | The project's address in the Console, after the `@` |
| `<operator-token>` | A signed-in operator's token. The Console attaches it for the editor; a direct caller supplies its own. The TypeScript snippet reads it from the `K9O_OPERATOR_TOKEN` environment variable. | The operator's sign-in |
| `<vault-secret-name>` | The name of a Vault secret | The project's Vault |
| `<directory-host>` | The directory server's host name | Your directory administrator |

## 9. Where to go next

- [Usage guide](usage-guide.md): sign-in, social, branding, MFA, directory and approvals, task by task.
- [API reference](api-reference.md): every setting, the route, the grants and the errors.
- [Snippets](snippets/illustrative/): the SDK and curl files quoted in these pages.
