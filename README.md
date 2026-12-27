# SE ROT & RUT Tax Deduction

Offline-capable Swedish Skatteverket ROT (30% renovation labour, max 50,000 SEK/person/year) and RUT (50% household services labour, max 75,000 SEK/person/year combined) invoice deduction calculator — 100% local in the browser.

- **Applicable region**: Sweden (`SE` · Skatteverket 2025–2026 rules)
- **Public directory**: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)
- **Source repository**: `se-rot-rut`

## Features

- **ROT & RUT rates**: Standard ROT 30% and RUT 50%, plus an optional 2025 temporary 50% ROT rule switch (for payments 12 May – 31 Dec 2025).
- **1 or 2 applicants (*delägare*)**: Automatic per-person and 2-applicant combined cap tracking (50k/100k ROT sub-cap and 75k/150k combined ROT + RUT cap) with exact integer öre rounding (`customerPays + deduction === grossTotal`).
- **Incl. / Excl. 25% VAT (*moms*)**: Enter labour and materials either including or excluding 25% VAT; deductions apply strictly to eligible labour cost including VAT.
- **A4 specification print**: Built-in `@media print` A4 *Fakturaunderlag* layout with optional contractor, customer, property ID, and payment date fields.
- **Zero uploads & offline**: Runs completely offline with zero external runtime dependencies, plus single-file offline HTML export.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/se-rot-rut/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a standalone copy.

Automatic language selection uses the browser's primary language (`sv` or `en`), falling back to `en` for unsupported languages. During `Beta`, the UI supports Swedish (`sv`) and English (`en`); language selection is located at the top of the Help (?) dialog.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
