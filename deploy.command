#!/bin/bash
# Double-click to publish the app to your own Vercel account.
cd "$(dirname "$0")" || exit 1
fail() { echo; echo "$1"; read -r -p "Press Return to close."; exit 1; }
command -v npx >/dev/null || fail "Node.js is not installed. Get it from https://nodejs.org"
vc() { npx --yes vercel@latest "$@"; }

echo "1/4 Sign in to Vercel";            vc login || fail "Sign-in failed."
echo "2/4 Create or connect the project"; vc link --yes --project kerala-placement-hub || fail "Could not set up the project."
echo "3/4 Settings"
read -r -s -p "Choose a site password (12+ characters): " pw; echo
[ ${#pw} -ge 12 ] || fail "The password is too short."
printf '%s' "$pw" | vc env add APP_PASSWORD production --force || fail "Could not save the password."
if [ -f .env.local ]; then
  read -r -p "Upload the API keys in .env.local to this Vercel project? (y/n) " yes
  if [ "$yes" = "y" ]; then
    while IFS='=' read -r name value || [ -n "$name" ]; do
      value="${value%$'\r'}"
      case "$name" in ADZUNA_*|JOOBLE_*|JSEARCH_*|CAREERJET_*|GREENHOUSE_*|LEVER_*)
        [ -n "$value" ] && { printf '%s' "$value" | vc env add "$name" production --force || fail "Could not save $name."; } ;;
      esac
    done < .env.local
  fi
fi
echo "4/4 Publishing";                    vc deploy --prod || fail "Publishing failed. Copy the messages above."
echo; echo "Done. Open the Production address shown above. Any user name works with your password."
read -r -p "Press Return to close."
