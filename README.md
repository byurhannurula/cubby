<img src="public/icon-192.png" alt="" width="72" />

# Cubby

A self-hosted inventory for electronics kits and homelab hardware. It answers three questions: do I have it, how many are left, and what did I pay.

Built for one home. There is no login, so keep it on your own network.

## What it does

- **Kits with values.** A resistor kit holds a count for each value. Resistors show their colour bands, and a search for `4k7` finds the value in every kit.
- **Command center.** Cmd+K, Ctrl+K or `/` searches items, values, categories and actions.
- **Purchases.** Price, date, store and link of each purchase, with totals per year. Dollars convert to euro at the average rate of the month.
- **AliExpress links.** Paste one to fill in the name, photo and category.
- **Own categories and details.** Cables, devices and tools fit as well as parts do.
- **Import and export.** CSV or ZIP with photos in; CSV, JSON or a full backup out.
- **Phone app.** Add it to the home screen. The offline copy needs HTTPS.

## Run it with Docker

The image is `ghcr.io/byurhannurula/cubby`, for `linux/amd64`. It exists after the first release.

1. Copy [`infra/compose.yaml`](infra/compose.yaml) to a folder on the server.
2. Make the data folder there. The app runs as user 1000, so that user must own it:

   ```bash
   mkdir -p data && sudo chown 1000:1000 data
   ```

3. While the repository is private, the image is too. Sign in once with a GitHub token that has `read:packages`:

   ```bash
   docker login ghcr.io -u <github-user>
   ```

4. Start it, and use the same command to update:

   ```bash
   docker compose pull && docker compose up -d
   ```

Open `http://<server>:4600`.

**Never open the port to the internet** without a proxy that asks for a login: anyone who reaches the app can change or replace everything.

## Your data

Everything is in the `data` folder: the SQLite database (`cubby.db`) and the photos (`images`). Git ignores it.

- The server copies the database to `data/backups` each day and keeps 14 copies. These copies have no photos and sit on the same disk.
- For a full backup, use Settings, Export. The ZIP has the database content and the photos.
- Restore replaces everything. Import only adds.

## Development

Needs Node 26 and pnpm.

```bash
pnpm install
pnpm dev:demo   # sample items in ./data-demo
pnpm dev        # your own items in ./data
pnpm check      # types, lint, format, tests
```

Both servers use <http://localhost:4600>. After a change in `src/server/db/schema.ts`, run `pnpm db:generate`; migrations run when the server starts.

Built with Next.js, SQLite (Drizzle), Tailwind CSS and shadcn/ui. The structure and design rules are in [`AGENTS.md`](AGENTS.md).

## Release

```bash
pnpm release:patch   # or release:minor, release:major
```

It runs the checks, then makes and pushes a version tag. GitHub Actions builds the image for that tag and publishes it to GHCR.
