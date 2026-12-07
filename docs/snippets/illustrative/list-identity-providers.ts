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
