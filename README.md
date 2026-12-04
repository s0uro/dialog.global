# DIALOG

> Understand your glucose. Understand your health.

DIALOG (working domain: dialog.cy — not yet confirmed) is a free, bilingual (English/Greek) diabetes self-management platform for web and
mobile, for people living with type 1, type 2, gestational and other types of diabetes.

**Status: Phase 1 (application shells).** Accounts and security (registration, email
confirmation, sign-in, two-step verification, password reset, account deletion) work on the web.
The web and mobile application shells, design system and component library are in place.
**No health-tracking features are available yet**: module pages state the phase in which each
arrives; see [ROADMAP](docs/product/ROADMAP.md).

Internal identifiers (namespaces, package names, database, bundle ID, cookie names) still use
`glucotrack` on purpose; see [BRANDING_MIGRATION](docs/product/BRANDING_MIGRATION.md).

> DIALOG does not diagnose, prescribe or calculate insulin doses and does not replace
> professional medical advice.

## Stack

| Area    | Technology                                                                                                              |
| ------- | ----------------------------------------------------------------------------------------------------------------------- |
| Web     | React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 7, TanStack Query, React Hook Form, Zod, Recharts, i18next |
| Mobile  | React Native 0.88, Expo SDK 58, Expo Router, TanStack Query, expo-sqlite                                                |
| Backend | .NET 10 LTS, ASP.NET Core, EF Core 10, FluentValidation, Asp.Versioning, OpenAPI + Swagger UI                           |
| Data    | PostgreSQL 17                                                                                                           |
| Infra   | Docker, Docker Compose, nginx, GitHub Actions                                                                           |

## Quick start

```bash
scripts/dev-setup.sh        # .env with random secrets + dependencies
docker compose up --build   # http://localhost:8080
```

Development without Docker for the apps: see [DEVELOPMENT.md](docs/development/DEVELOPMENT.md).

## Repository

```
apps/web  apps/mobile  backend/  packages/{design-tokens,shared-types,validation,api-client,i18n}
infrastructure/  docs/  scripts/  .github/workflows/
```

## Documentation

| Document                                                                                                     |                               |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| [Product spec](docs/product/PRODUCT_SPEC.md) · [Roadmap](docs/product/ROADMAP.md)                            | what and when                 |
| [Architecture](docs/architecture/ARCHITECTURE.md) (+ ADRs)                                                   | how                           |
| [Database](docs/database/DATABASE.md) · [API](docs/api/API_SPEC.md)                                          | data and contract             |
| [UI/UX guidelines](docs/design/UI_UX_GUIDELINES.md)                                                          | design system & accessibility |
| [Security](docs/security/SECURITY.md) · [Privacy](docs/privacy/PRIVACY.md)                                   | controls and assessments      |
| [Development](docs/development/DEVELOPMENT.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) | working on the code           |

## Compliance

No claim of GDPR, MDR or other regulatory compliance is made. Required assessments are listed in
[PRIVACY.md](docs/privacy/PRIVACY.md).
