# Kaisse Drugstore POS — Parapharmacie & Supérette

Caisse POS tactile spécialisée pour drugstores, parapharmacies et supérettes (scan code-barres EAN-13, suivi des lots et alertes de péremption < 30 jours, TVA 7 % / 19 %, timbre fiscal, ticket 80mm, export CSV).

## Démarrage
```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:push
pnpm dev
```
Port par défaut : `http://localhost:3001` — PINs : `1234` (Gérante), `0000` (Vendeur).
