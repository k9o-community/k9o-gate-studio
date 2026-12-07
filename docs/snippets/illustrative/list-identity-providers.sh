# Illustrative: shows the shape of the call. Replace the placeholders for your project.

# List the project's end-user identity providers through the Gate Studio function.
curl -X GET "<gateway-url>/@<project-slug>/extensions/gate-studio/api/gate-studio/identity-providers" \
  -H "Authorization: Bearer <operator-token>"
