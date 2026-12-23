# Repository Guidelines

## Project Structure & Module Organization

This repository is a Vite + React storefront. Application code lives in `src/`: reusable UI in `components/`, page-level views in `containers/`, shared state in `hooks/`, routing in `routes/`, layouts in `layouts/`, and API clients/helpers in `services/` and `utils/`. Static files served as-is belong in `public/`; imported images and other bundled assets belong in `src/assets/`. There are currently no test files or dedicated test directory.

## Build, Test, and Development Commands

Use Yarn 1.22.22 (the repository includes `yarn.lock`):

- `yarn install --frozen-lockfile` installs the locked dependencies.
- `yarn dev` starts the Vite development server.
- `yarn build` creates the production bundle in `dist/`.
- `yarn preview` serves the built bundle locally for review.
- `yarn lint` runs ESLint across the repository.

No test script or test framework is configured. Run `yarn lint` and `yarn build` before submitting changes; manually check affected flows in the browser.

## Coding Style & Naming Conventions

Use two spaces, single quotes, semicolons, trailing commas, and an 80-character print width, as configured in `.prettierrc.json`. ESLint checks JavaScript, JSX, React Hooks, and Vite refresh conventions. Use PascalCase for React components and component directories (for example, `CardProduct/`), camelCase for functions, variables, and utility files (for example, `formatPrice.js`). Keep component styles alongside the component in `styles.js` where practical.

## Testing Guidelines

There are no automated tests or coverage requirements at present. For behavior changes, verify relevant routes and user flows in the browser, including loading and error states. If adding tests, first introduce a suitable test framework and document its command in `package.json`.

## Commit & Pull Request Guidelines

Recent history uses short, informal subjects, often in English or Portuguese (for example, `update banner` and `Configuraão de datas`). Keep commit subjects concise and action-oriented; consistent capitalization and clear wording are encouraged. Pull requests should explain the user-visible change, list validation performed (`yarn lint`, `yarn build`, and manual checks), link related issues when available, and include screenshots for visual changes.

## Security & Configuration Tips

Do not commit secrets or production credentials. Browser code and `VITE_*` values are public after bundling; use them only for non-secret configuration. Keep authorization, price calculation, and payment verification enforced by the API, not only by client-side checks. Use HTTPS for deployed API connections.
