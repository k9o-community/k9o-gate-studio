# Gate Studio usage guide

Eight tasks, in the order an operator does them. The first ends in a sign-in flow that has passed its test and is ready to publish. This page is for integrators and operators. Setting names, ranges and rules are in the [API reference](api-reference.md#3-settings) and in [Install and configure](README.md#4-install-and-configure).

## Contents

1. [Make a sign-in flow ready to publish](#1-make-a-sign-in-flow-ready-to-publish)
2. [Choose how people sign up](#2-choose-how-people-sign-up)
3. [Offer social sign-in](#3-offer-social-sign-in)
4. [Brand the pages](#4-brand-the-pages)
5. [Require a second step](#5-require-a-second-step)
6. [Connect a directory](#6-connect-a-directory)
7. [Follow a change held for approval](#7-follow-a-change-held-for-approval)
8. [List the identity providers from a script](#8-list-the-identity-providers-from-a-script)

How the editor behaves in every task: each setting is saved as you change it, a text or number field when you leave it or press Enter, and a checkbox or a select at once. A refused save puts the field back to its last accepted value. A save that fails for a status the editor does not map shows "Could not save this change (error N)". Publishing and rolling back are done from the Console, not from the editor. The placeholders are in the [README](README.md#8-placeholders).

## 1. Make a sign-in flow ready to publish

**Goal.** Choose the ways people sign in, set how long a sign-in lasts, and pass the test the Console requires before it publishes a sign-in flow.

**Before you start.**

- Gate Studio is installed in the project.
- You have write permission on the flow. Without it the fields are disabled and the Test panel is absent.

**Steps.**

1. Open the sign-in flow from the Console's identity area. If the editor says "No auth flows configured", press "Create your first flow".
2. In "Ways to sign in", tick the methods end users may use: Password, Email sign-in link, One-time code, Single sign-on (OpenID Connect), Single sign-on (SAML), Active Directory. The preview updates as you tick.
3. Open "Sessions". "Session length (seconds)" takes 3600 to 31536000 and "Access token lifetime (seconds)" takes 300 to 3600. Leave a field empty to use the project's default; clearing a field and leaving it saves that choice. "Create your first flow" writes 3600 and 900.
4. Open "Hosted page" to copy the project's sign-in address, the Gate origin and the link to add to your app. The step is read only.
5. Scroll to "Test this flow" and press "Start test".
6. Fill the step the panel shows and press "Submit step". If the sandbox asks for a further step, such as a one-time code, fill it and press "Submit step" again.

The sandbox test checks the draft's own rules: required fields are present, the password meets the policy and the sign-up path is enabled. It does not check that an end user exists or that a password is correct, so the values you type need not belong to a real user.

**Check a real account (optional).** On a password step, "Also check a real account" appears under the fields, with the line "Checks this email and password against a real user of this project. Nobody is signed in." It is unticked by default and is not shown on other flow types or other methods. Tick it and press "Submit step" to also check the typed email and password against a real user of the project. The result appears in its own line beside the test result, and it never changes whether the test passed or whether the flow can be published:

| The line reads | It means |
|---|---|
| "Password matched. This does not show the person can sign in: a second step may still apply." | The password matched a real user. The person may still be asked for a second step. |
| "The email and password did not match a user of this project." | No user matched the email and password |
| "Too many attempts. Wait before checking again." | The account is locked or the check is rate limited |
| "Password sign-in is not turned on for this project." | The project does not allow password sign-in |
| "Check unavailable. Try again shortly." | The check could not run |
| "The real-account check is not available for this project." | The answer carried no check result |

Nothing is shown when the check did not run, for example when the draft rejected the attempt.

**Check.** The panel reads "Test passed: the draft accepted this attempt. This flow can be published." and "Recent tests" lists "Passed" with a duration in seconds. Publish from the Console.

**When it goes wrong.**

- "This change will lock out all users" appears when you untick the last method. Choose "Cancel" to keep it, or "Save anyway" if you mean it.
- "The test did not complete. Check the settings above and try again." means a step was rejected. The panel shows the diagnostics when the sandbox gives any. Fix the settings or the typed values and press "Run again".
- "Test sandbox unavailable. Try again shortly" means a call failed or timed out after 30 s. Press "Run again".
- "Start the test from your own signed-in session to check a real account." means the check was ticked and the test was not started from your own session. "Your session can't run this check." means your session may not run it. Either notice appears beside the checkbox, the test keeps running and your values stay. Untick the box and press "Submit step" to carry on without the check.
- "Check unavailable. Try again shortly." beside the checkbox means the check failed to run. The test is not marked as failed. Submit again, or untick the box.
- "Rate limit reached. Wait a moment before running another test." means the project has run more test sessions than its limit allows. Wait, then press "Run again".
- "The test session ended after 15 minutes. Start the test again." means a session stayed open too long. Press "Run again".
- Publishing answers 412 `GATE_STUDIO_LOGIN_FLOW_NOT_TESTED` when no test of the current draft has passed. Run the test again after any change you make to the draft.
- A banner above the form lists `field: message` entries when the stored flow holds a value the editor refuses, for example a lifetime outside its range. The form stays usable. Correct each named field.

**Next.** Task 2 sets how people sign up. Task 3 adds social sign-in.

## 2. Choose how people sign up

**Goal.** Choose the paths for creating an account and the rules a new account follows.

**Before you start.** None beyond write permission on the flow.

**Steps.**

1. Open the sign-up flow. In "Ways to sign up", tick the paths: Email and password, Email sign-in link, One-time code, Single sign-on or social provider.
2. Open "Account rules". Tick "Require email verification" to make new accounts confirm their email address. Tick "Let anyone sign up" for open sign-up; leave it off for accounts by invitation or from the admin side. Tick "Create accounts on first sign-in" for accounts created when someone signs in through a connected provider.

**Check.** Each box keeps its state after you leave the page and reopen the flow.

**When it goes wrong.** The editor's rules need at least one path ticked. A stored flow with none shows a banner that names `enabledPaths`. Tick a path.

**Next.** Task 3.

## 3. Offer social sign-in

**Goal.** Choose which of the project's identity providers the sign-in page offers.

**Before you start.** A project admin has created the providers in the Console, on the Identity providers page. The editor lists providers; it does not create, enable or test them.

**Steps.**

1. Open the social flow. In "Sign-in providers", each kind of provider the project has is a row with a tick box and a state: Enabled, Disabled, Partly enabled or Not set up. A tick covers every provider of that kind.
2. Under a provider that has a callback address, copy it with "Copy" and register it at the provider. The platform supplies the address; the editor never builds it. A directory provider has none.
3. Tick the providers people can use. The list of ticked kinds is saved as a whole each time you tick or untick.
4. To add or enable a provider, choose "Manage identity providers". The Console opens the Identity providers page.

**Check.** The preview shows one button per ticked provider. A ticked row that is Disabled reads "Ticked, but people will not see it until an admin enables it." A ticked row that is Not set up reads "A project admin has not set this up, so people never see it. Untick it to remove it."

**When it goes wrong.**

- The list reads "No identity providers are configured for this project yet." Create a provider in the Console and reload the editor.
- The list reads "Could not load the project's identity providers." The `GET /identity-providers` call failed. Reload the editor. See [Errors](api-reference.md#4-errors).
- The tick goes back and the row reads "This provider's sign-in setup failed its check. Fix it on the Identity providers page, then tick it again." Correct the provider in the Console, then tick it again.
- A provider you ticked does not appear to end users: at sign-in the page offers only the ticked kinds that are also enabled in the project.

**Next.** Task 4.

## 4. Brand the pages

**Goal.** Show your name, logo, wording and accent colour on the flow's pages.

**Before you start.** The logo is already hosted at an address the operator's browser can open. The editor takes that address; it does not upload a file.

**Steps.**

1. Open any flow and go to its "Branding" step.
2. Type the display name, header text, sub-header text and button label. Each is one line of up to 256 characters. Leave each field to save it.
3. Paste the logo address into "Logo URL" and leave the field.
4. Pick the accent colour with the swatch, or type a CSS colour such as `#1A66FF`. The swatch saves the pick when the picker closes.
5. Use "Desktop" and "Mobile" above the preview to see the page at full width and at 375 px.

**Check.** The preview shows your logo, wording and colour. While the logo is empty, or when its address fails to load, the preview shows a placeholder logo.

**When it goes wrong.**

- A text field is refused and a notice names the field: it holds a control character or an invisible formatting character, or it is longer than 256 characters. Retype it. The editor does not strip characters.
- The placeholder stays: open the logo address in a browser tab and fix the address.

**Next.** Task 5.

## 5. Require a second step

**Goal.** Make end users set up a second sign-in step, with a grace period to do it.

**Before you start.** None beyond write permission on the flow.

**Steps.**

1. Open the multi-factor flow. In "Second step", tick "Authenticator app code", "Security key or passkey" or both. The flow needs at least one method.
2. Open "Delivery" to see, read only, whether the project can send codes by email or text message. The step lists "Email: codes can be sent." or "Email: cannot send codes." with the reason, and the same for "Text message". The second step itself takes the two methods in step 1.
3. Open "Rollout". Set "Grace period (days)" (default 7, greater than 0) and "Number of recovery codes" (default 10, 1 or more).
4. For passkey options, open the passkey flow. Set "Device check", "Keep the passkey on the device" and "Fingerprint, face or PIN". "Offer passkeys in the sign-in field" appears only while "Keep the passkey on the device" is not "discouraged".

**Check.** The preview updates, and each field keeps the value you set after you leave it.

**When it goes wrong.**

- "Delivery" reads "This could not be loaded (<code>)". The Console refused or failed the read. Reload the editor.
- A passkey flow that stores "Offer passkeys in the sign-in field" as on with "Keep the passkey on the device" as `discouraged` is invalid, because browser autofill offers only passkeys stored on the device. A banner names `autoFill`. Change "Keep the passkey on the device" to "Preferred" or "Required", or turn the offer off.
- A weaker "Fingerprint, face or PIN" than "Required" shows a note: approvals that need a person present always require "Required", and a weaker choice applies to passkey sign-in only.

**Next.** Task 6 for a directory, or task 7 for approvals.

## 6. Connect a directory

**Goal.** Point the LDAP bridge at a directory server so people can sign in with their directory account.

**Before you start.**

- The directory's address, the base where users live, a filter that selects users, and a service account.
- The service account's password stored in the Vault. Keep its secret name at hand: `<vault-secret-name>`.
- The flow already holds its attribute map and group sync settings. The editor does not edit them, and the flow is shown with a banner alone when they are missing.

**Steps.**

1. Open the LDAP flow. In "Directory connection", choose the directory type and enter the server address, for example `ldaps://<directory-host>`. Tick "Use StartTLS" when the address starts with `ldap://`; a plaintext `ldap://` address without StartTLS is rejected.
2. In "Finding users", enter where to look for users and the user filter.
3. In "Service account", enter the service account's name and the name of the Vault secret that holds its password, typed as the field's hint says. The editor never shows the password.
4. To create or rotate the secret, choose "Manage identity provider". The Console opens the page where that is done under your own permissions.

**Check.** Each field shows the value you entered after you leave it. No banner appears above the form.

**When it goes wrong.** A banner reading "LDAP server unreachable — check host/port and firewall rules. Config saved; sync paused until reachable." means the gateway kept your change and could not reach the directory. The field keeps the value you typed. Check the address, StartTLS and the network path, and choose "Dismiss" to close the banner. Any other 503 puts the old value back and the banner reads "Connection error: <code>".

**Next.** Task 7.

## 7. Follow a change held for approval

**Goal.** Know what a field does while a Maker-Checker policy holds a change, and what you do next.

**Before you start.** The project has a Maker-Checker policy on the flow's settings.

**Steps.**

1. Change a setting. The Console answers that the change is held, and the field locks with a pending mark.
2. Ask the approver to decide the change in the Console.
3. Leave the editor open. When the approver answers, the editor is told.

**Check.** On approval the field unlocks and keeps your value. On rejection the field unlocks, shows its last accepted value, and a notice reads "The change was rejected by an approver".

**Pending notice.** A publish, revert or archive that loosens sign-in is held for a second operator's approval. While a change to the flow waits, the editor shows a notice at the top that reads "A change to this flow is waiting for a second administrator to approve it.", with an "Approval:" line giving the approval's id when there is one. The notice is for information only: every field stays editable, and the approval itself is decided in the Console.

**When it goes wrong.** If you close the editor while a change is held, the field does not follow the answer. Reopen the flow to see the value it holds.

**Next.** Publish the flow from the Console when its settings are as you want them. Task 8 reads the provider list outside the editor.

## 8. List the identity providers from a script

**Goal.** Read the project's identity providers with an operator's token, the same call the social flow makes.

**Before you start.**

- The operator holds `PROJECT_MEMBER` or above on the project.
- You have `<gateway-url>`, `<project-slug>` and `<operator-token>`. See [Placeholders](README.md#8-placeholders).

**Steps.**

1. Send `GET` to the route in the [API reference](api-reference.md#get-identity-providers) with the token in the `Authorization` header.
2. Read `providers` from the 200 response. Each entry holds `id`, `providerType`, `displayName`, `enabled`, `tierGating` and `redirectUri`.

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

**Check.** The call answers 200 with a `providers` array, empty when the project has no identity provider.

**When it goes wrong.**

- 401 `GATE_STUDIO_NO_OPERATOR`: the request carried no operator token. Send one.
- 403 `principal_not_admitted`: the caller used a personal access token or a service token. An extension route is called with an operator session only.
- 405 `GATE_STUDIO_METHOD_NOT_ALLOWED`: the method was not `GET`.
- 502 with the platform's own code, or `GATE_STUDIO_PLATFORM_UNREACHABLE`: see [Errors](api-reference.md#4-errors).

**Next.** The [API reference](api-reference.md) lists every setting and error.
