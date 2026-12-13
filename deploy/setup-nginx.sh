#!/usr/bin/env bash
# Installs the nginx site for the API and requests the TLS certificate.
# Must run as root, after the DNS A record for the domain points to this host:
#
#   ssh vps 'sudo bash /home/tom/projects/css_strategy_editor/deploy/setup-nginx.sh'
#
# Safe to re-run: the site file is overwritten, the symlink is refreshed and
# certbot keeps an existing certificate.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOMAIN="api.cs-strategy.tasse-voll-code.de"
SITE="/etc/nginx/sites-available/api.cs-strategy"

if [ "$(id -u)" -ne 0 ]; then
    echo "bitte mit sudo ausführen" >&2
    exit 1
fi

install -m 644 "$REPO/deploy/nginx-api.conf" "$SITE"
ln -sfn "$SITE" /etc/nginx/sites-enabled/api.cs-strategy

nginx -t
systemctl reload nginx

certbot --nginx -d "$DOMAIN" --redirect --keep-until-expiring --non-interactive

echo "nginx-Site und Zertifikat für https://$DOMAIN eingerichtet"
