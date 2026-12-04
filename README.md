# Everhaven private dashboard

A protected demonstration page served on DigitalOcean through LayerV. The public demo case study is a separate Netlify deployment in `joeollis/everhavencapital`.

## Active deployment (since 2026-11-04)

The original deployment used qURL CLI 3.6.1 directly on the droplet, under the personal production account `joeollis@clearcap.consulting` (managed at https://layerv.ai/login/). On **3 December 2026**, the installed CLI and running connector were upgraded to **4.8.0**. Check the installed version before any CLI maintenance; updating dashboard files does not require changing the connector or its identity.

- **Origin:** the host's Nginx serves `/srv/everhaven/dashboard` (a clone of this repo) on **127.0.0.1:8080 only**, using `nginx.conf` with its root rewritten. No public listener.
- **Publishing:** `qurl publish http://127.0.0.1:8080 --id everhaven-dashboard` → private tunnel resource, CRID `aegpksbcdorb35e7sifvkhtjxbowoucm2zytyii23mfjax7iqb6spuejxbzq`.
- **Supervision:** the CLI's native background service, the systemd user unit `ai.layerv.qurl.share-daemon.service` for root, enabled, with `loginctl enable-linger root` so it starts at boot.
- **Public site:** the homepage opens `https://qurl.link/aegpksbcdorb35e7sifvkhtjxbowoucm2zytyii23mfjax7iqb6spuejxbzq`. The resource has private `email_capture` access: anyone who verifies an email may try the demo. LayerV receives that email. Do not use the older Netlify link-minting function for this policy.

### Historical installation (November 2026)

The commands below record the original setup; they are not the current installation guide. For a new installation, use [the current server guide](https://everhavencapital.com/protect-a-resource/). Preserve the existing qURL identity and state.

```sh
apt-get install -y nginx curl
git clone --depth 1 https://github.com/joeollis/everhaven-dashboard-tunnel /srv/everhaven
sed 's#/usr/share/nginx/html#/srv/everhaven/dashboard#' /srv/everhaven/nginx.conf > /etc/nginx/sites-available/default
nginx -t && systemctl restart nginx && curl -s 127.0.0.1:8080/healthz
curl -fsSLo /tmp/qurl.deb "https://github.com/layervai/qurl-integrations/releases/download/v3.6.1/qurl_3.6.1_linux_$(dpkg --print-architecture).deb"
apt-get install -y /tmp/qurl.deb && loginctl enable-linger root
read -rsp 'Account key: ' K; echo; printf %s "$K" | qurl login; unset K   # login BEFORE the first publish
qurl publish http://127.0.0.1:8080 --id everhaven-dashboard
```

The original installation used an account-key login before publication. Do not repeat that step on this existing deployment. The current new-server guide creates an identity automatically and needs no account or API key for private email invitations; optional account linking preserves that identity.

### Connector upgrade verified 3 December 2026

Installed the official `qurl_4.8.0_linux_amd64.deb` after checking its release SHA-256 (`5faf899d077737214ff066df75bc36f9c97d969661a7bde1f74950fa08d5b1d2`), then ran `qurl start` on the existing CRID to refresh the native job. At `2026-12-04T03:23:59Z`, the actual running process reported 4.8.0 and job version `6/4.8.0`. Its state remained `/root/.local/state/qurl/connector-v2`; no identity files were moved, copied or deleted. The old and new verified packages are retained in `/root/qurl-upgrade-20261203/`.

The original resource remained serving with `private: true` and `email_capture` policy version 1. Nginx returned `everhaven-private-origin` on loopback only. The consumer entry retained the verified dashboard hostname. Outside requests received no application content. This upgrade check did not repeat new-recipient enrollment, an admitted browser visit or a server reboot; see [the dated evidence](https://everhavencapital.com/protection-evidence.md).

### Operations

```sh
qurl status <CRID>                      # want Desired: on / Observed: serving
qurl whoami                             # owner should be the personal account
systemctl --user restart ai.layerv.qurl.share-daemon.service
cd /srv/everhaven && git diff --quiet && git diff --cached --quiet && git pull --ff-only origin main
```

### Retired deployments (kept on disk for rollback only)

The previous Docker deployments live in `/opt/everhaven-tunnel`: `compose.enterprise.yaml` (qurl v2.6.0 on the `joe@layerv.ai` Enterprise account, stopped 2026-11-04), `compose.native.yaml`, `compose.production.yaml` + `compose.bootstrap.yaml`, and the legacy sandbox `compose.yaml`. **Never run `docker compose down` on any of these files.** They share one Compose project name, so `down` on one removes containers the others depend on. Use `stop` / `up -d` with the specific file. Do not delete their state directories.

## Custom domain and email entry

`dashboard.everhavencapital.com` is bound to the private resource on the publisher's personal account. The earlier September limitation on the Enterprise deployment is historical. On 3 December 2026, the owner API confirmed `private: true` and `consumer_access: {mode: "email_capture", version: 1}`; an unauthenticated browser showed the email entry form and verified dashboard domain. That policy repair did not repeat a full admitted-session test. Keep the origin private; no inbound web ports are required.

## Demo content and validation

The page continues the public case study’s “Public website. Private dashboard.” story with “You’re inside the private dashboard.” It makes the real domain, private access and independent outside scan the focus. A curved arrow points toward the address bar on desktop; mobile keeps the text cue. The page contains no sample business data. Access rules describe this demo’s verified-email entry, scope to this application, and the publisher’s configurable policy. No session duration or expiry countdown is invented. A fresh request to `healthz` checks the protected origin on arrival, every minute and on demand. A connection failure is not proof of expiry; checks continue and can recover. `check_protected_access` is the optional read-only WebMCP tool.

The public case study contains an explicitly requested screenshot of the protected page heading; it excludes connection results and is not evidence of an admitted session. Keep application source and the earlier `report.md`, `report.json` and `report.csv` downloads out of Netlify's public directory.

Run `node --test tests/*.cjs`, `node --check dashboard/app.js` and `git diff --check` before updating the server checkout. Nginx serves the files directly; no connector restart or account change is needed for content updates.
