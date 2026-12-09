# Nocturne Cold Brew

Nocturne Cold Brew is a React storefront featuring three cold brew products: Night Brew, Cold Cream, and Caramel Dusk. It includes product and offer sections, a cart experience, and a journal.

## Requirements

- [Bun](https://bun.sh/) (the project package manager)

## Development

Install dependencies and start the Vite development server:

```sh
bun install
bun run dev
```

Run the TypeScript check and create a production build:

```sh
bun run lint
bun run build
```

Preview the production build locally:

```sh
bun run preview
```

## Environment

The current storefront does not require environment variables. `.env.example` is retained as a reference.

The cart, checkout confirmation, and contact form are client-side demonstrations; they do not submit orders or send form data to a service. Product imagery and fonts load from external services and require an internet connection.

## Deployment

The site is configured for GitHub Pages and deploys from the `main` branch through GitHub Actions:

https://muusayedwork-sys.github.io/nocturne-cold-brew/
