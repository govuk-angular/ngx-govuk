# Compatibility check

`npm run lib:compat` builds a small app on the first and latest release of each
version of Angular the library supports, using the package in `dist/ngx-govuk`
as a consumer would. It renders every docs site example in each app, so it
catches problems the library's own tests can't, such as a package that fails
when it's imported.

Run `npm run lib:build` first. To check one version, give its major number:
`npm run lib:compat -- 21`.

`scripts/check-compat.mts` copies this folder to a temporary folder for each
version, adds a `package.json` and the examples, then installs, builds and
tests it.
