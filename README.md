# Ultimate Calculator

**Live at [www.324calculators.online](https://www.324calculators.online)**

324 calculators and converters across 20 categories in one web app that also works offline. Results update as you type, with charts, tables and step-by-step working. It is plain HTML, CSS and JavaScript, with no framework.

![Scrolling the home page: search, popular calculators and the category list](assets/readme/tour.gif)

## What's inside

| Category | Count | Category | Count |
|---|--:|---|--:|
| Personal Finance | 13 | Unit Converters | 38 |
| Loans & Mortgage | 12 | Date & Time | 12 |
| Investing | 21 | Physics | 17 |
| Business | 14 | Chemistry | 18 |
| Tax & Salary | 9 | Electronics | 19 |
| Health | 17 | Computing & Tech | 18 |
| Fitness & Sport | 9 | Home & Construction | 19 |
| Math | 20 | Weather & Environment | 17 |
| Algebra & Calculus | 11 | Everyday Life | 18 |
| Statistics & Probability | 13 | | |
| Geometry | 9 | **Total** | **324** |

## Highlights

### Graphing calculator

Plot up to six functions, with pan, zoom and pinch, tracing, value tables and PNG export. Roots, extrema and intersections are found and marked automatically. Here, two presets are added to `sin(x)` and `x^2/4 - 1`, and hovering traces all four curves at once.

![Adding x^3 - 3x and e^(-x^2) to the graph, then tracing all four curves](assets/readme/graphing.gif)

### Chemical equation balancer

Type a reaction and get the smallest whole-number coefficients, an atom count for each element and the step-by-step working. The formula parser knows all 118 elements.

![Typing KMnO4 + HCl = KCl + MnCl2 + H2O + Cl2 and getting 2 KMnO4 + 16 HCl → 2 KCl + 2 MnCl2 + 8 H2O + 5 Cl2](assets/readme/equation-balancer.gif)

### Scientific calculator

The answer previews as you type. The calculator also has 2nd functions, DEG/RAD, memory, history, physical constants and full keyboard control.

![Typing sin(30)+2^10×π on the keypad, with the answer 3217.49 previewed live](assets/readme/scientific.gif)

### Finance and loans

Loan/EMI, mortgage (PITI, PMI, extra payments), compound interest, SIP, retirement, debt payoff, refinance, tax and salary, with amortization schedules and charts.

![Mortgage calculator showing the monthly payment and its breakdown](assets/readme/mortgage.png)

### And the rest

- **Unit converters** covering 397 units across 36 quantities, plus cups-to-grams for 24 baking ingredients and shoe sizes. A currency converter uses live exchange rates and shows history charts.
- **Science and engineering**: titration curves, resistor colour codes, Bode plots and a 555 timer, along with physics, statistics, algebra and calculus.

## Using it

- Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> or <kbd>/</kbd> to search. The search box also does arithmetic: type `1500 * 1.08^10` and it shows the answer.
- Number fields accept arithmetic too, so `2400 * 12` works where a yearly figure is asked for.
- Calculator forms keep their inputs in the URL. The share button copies a link to the filled-in calculator.
- Click any result to copy it. Tables download as CSV, and every page prints cleanly.
- Star calculators to keep them as favourites.
- Settings: dark, light or system theme, six accent colours (orange by default) and 0 to 6 decimal places. Favourites and settings are stored in your browser.

## Running it

No build is needed to run it locally. Serve the folder with any static server:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

The deployed site is built with `node tools/build.mjs`, which writes `dist/`: a page with its own URL for every calculator and category (such as `/c/loan`), plus `sitemap.xml` and `robots.txt`. Vercel runs it on each deploy, so new calculators are added to the sitemap automatically. Run locally, the app uses `#/c/loan` style links instead.

All calculations run in your browser. The app makes only two kinds of network request: Google Fonts, and exchange rates for the currency converter, which come from open.er-api.com and fall back to frankfurter.app. A service worker caches the app after the first visit, so it keeps working offline.

## Project structure

```
index.html              app shell; loads every script in order
manifest.webmanifest    install metadata
sw.js                   service worker (offline cache)
assets/icon.svg         app icon
css/app.css             design system: layout, components, themes and accents
css/simple.css          the current look: flat panels and IBM Plex type, loaded after app.css
js/core/util.js         formatting, DOM and maths helpers, settings storage, clipboard
js/core/expr.js         expression parser used by the search box, number fields and calculators (no eval)
js/core/registry.js     categories, calculator registry and search
js/core/icons.js        extra icons
js/core/charts.js       Chart.js theming and config
js/app.js               routing, forms, results, command palette, settings
js/special/             scientific, graphing and currency tools
js/calcs/               one file per category
vendor/                 Chart.js 4.4.1
tools/build.mjs         builds the deployed site, sitemap and robots.txt
vercel.json             Vercel build settings
```

## Adding a calculator

Register it with `UC.add` in the matching `js/calcs/*.js` file. The app builds the form, re-runs `compute` on every change and renders whatever it returns.

```js
UC.add({
  id: 'tip-simple', cat: 'everyday', name: 'Simple Tip',
  desc: 'Tip and each person’s share of a bill',
  inputs: [
    { id: 'bill', label: 'Bill', type: 'number', unit: '$', value: 84 },
    { id: 'pct', label: 'Tip', type: 'number', suf: '%', value: 18, slider: [0, 35, 1] },
    { id: 'n', label: 'People', type: 'number', value: 3, min: 1, step: 1 }
  ],
  compute(v) {
    if (!(v.bill > 0)) UC.fail('Enter the bill amount.');
    const tip = v.bill * v.pct / 100;
    return {
      results: [
        { label: 'Each person pays', value: (v.bill + tip) / v.n, fmt: 'money', primary: true },
        { label: 'Tip', value: tip, fmt: 'money' }
      ],
      steps: ['Tip = ' + v.bill + ' × ' + v.pct + '% = ' + tip.toFixed(2)]
    };
  }
});
```

- `id` must be unique, and `cat` must be one of the category ids in `js/core/registry.js`.
- Input types: `number`, `select`, `toggle`, `text`, `textarea`, `date`, `time` and `color`, plus `section` and `info` for layout. Add `show: (v) => ...` to show a field only when it applies.
- `compute` returns `results` and, optionally, `charts`, `tables` (these get CSV download automatically), `steps` and `note`. `UC.fail(message)` shows an input error in place of results.
- Common formats: `money`, `int`, `pct:1`, `num:2`, `sig:6`, `sci`, `duration`.
- If you add a new file, add its `<script>` tag to `index.html`, add the path to `CORE` in `sw.js`, and bump `CACHE` there so returning visitors get the new version.
