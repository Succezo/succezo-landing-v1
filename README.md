# Succezo Landing v1

**A self-hosted workspace for landing pages, bookings and customer operations.**

[Visit Succezo](https://succezo.com/) · [Setup](SETUP.md) · [Deployment](DEPLOYMENT.md)

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-frontend-087EA4?logo=react&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-storage-003B57?logo=sqlite&logoColor=white)

## Overview

This repository contains the BookMe landing platform distributed as Succezo Landing v1. It combines an Express API with a React frontend and SQLite storage.

- Landing pages, forms and bookings
- Contacts, CRM and commerce modules
- Messaging and integration adapters
- Self-hosted deployment options

## Quick start

Before first startup set `BOOTSTRAP_ADMIN_EMAIL` and a unique `BOOTSTRAP_ADMIN_PASSWORD` (16 characters minimum, 72 bytes maximum) in the backend environment. Remove both after the administrator is created. Public setup is disabled. Check `/api/health` for failed modules before routing traffic.

Install Node.js 22.12 or later and npm. From the repository root run

~~~bash
npm ci --prefix backend
npm ci --prefix frontend
cp backend/.env.example backend/.env
~~~

Set a strong, unique `JWT_SECRET` in `backend/.env`. Start each service in its own terminal.

~~~bash
npm --prefix backend run dev
~~~

~~~bash
npm --prefix frontend run dev
~~~

Open the URL printed by Vite. The backend defaults to port 3001.

## Development

~~~bash
npm --prefix backend test
npm --prefix frontend run build
~~~

The backend test command checks JavaScript syntax. See [features](FEATURES.md) and [integrations](INTEGRATIONS.md) for module details.

## Security

Keep environment files, databases and uploads outside Git. Review [security notes](SECURITY_AUDIT.md) before exposing the service. Integrations require provider credentials.

## License

Proprietary. All rights reserved.

## Verification and limitations

The frontend build and backend syntax checks pass. Some interface modules still use sample data and require integration validation before production use. The frontend build reports a large bundle warning.

## Payment and integration checks

Run `npm --prefix backend test` to exercise authenticated payment requests against a temporary SQLite database with simulated provider responses. These tests make no charges. Before deployment, verify checkout, declined payments, refunds and signed callbacks in the intended provider sandbox.

The production payment, shipment and Google Business screens list configured connections. Their demonstration dashboards are limited to development builds. Connection status comes from stored configuration and does not guarantee provider availability.

Configure a unique provider signing secret in each active Stripe or Razorpay integration under `config_json.webhook_secret` (at least 16 characters). Send callbacks to `/api/integrations/payment/webhook?integration_id=<id>`. The endpoint verifies signatures and records event identifiers once. It does not settle invoices or authorize fulfillment. Unsupported configurations return HTTP 503. Push delivery reports failure when unavailable. Legacy payment fixtures require both `NODE_ENV=test` and `BOOKME_SIMULATE_PAYMENTS=1`. Never enable simulation in a deployed service.

## Release checks

Run `npm run test:startup` from the root to exercise authentication in a disposable local database. Run `npm run test:readiness` to also require healthy module initialization. The current build fails this gate. See [startup failures](STARTUP.md) before deploying.
