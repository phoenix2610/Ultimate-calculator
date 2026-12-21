# Ultimate Calculator

**Fast, plain calculators and converters.** 324 calculators and converters across 20 disciplines, with live charts, step-by-step working and a luxurious plain light and dark themes with a choice of accent colours.

## Highlights

- **Scientific calculator** — live preview, 2nd functions, DEG/RAD, memory, history, physical constants and full keyboard control.
- **Graphing calculator** — up to six functions, pan/zoom/pinch, tracing, automatic roots, extrema and intersections, value tables and PNG export.
- **Finance & loans** — loan/EMI, mortgage (PITI, PMI, extra payments), compound interest, SIP, retirement, debt payoff, refinance, tax and salary, all with amortization schedules and charts.
- **Unit converters** — 397 units across 30+ quantities, plus live currency rates with history charts.
- **Science & engineering** — physics, chemistry (formula parser for all 118 elements, equation balancer, titration curves), electronics (resistor colour codes, Bode plots, 555 timer), statistics, algebra and calculus.
- **Everyday life** — health and fitness, home & construction, weather & environment, computing & tech, date & time, cooking, grades and more.

Every result can be copied, every form state is shareable via URL, tables export to CSV, and pages print cleanly.

## Running it

There is no build step. Serve the folder with any static server and open it:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

Calculations run entirely in the browser. The only network calls are for fonts and live exchange rates; a service worker caches everything else for offline use.

## Structure

```
index.html            app shell
css/app.css           design system (themes, accents, components)
js/core/              utilities, safe expression parser, registry, chart builder
js/app.js             routing, forms, results, command palette, preferences
js/special/           scientific, graphing and currency tools
js/calcs/             one file per category
sw.js                 offline cache
vendor/               Chart.js 4.4.1
```

To add a calculator, call `UC.add({ id, cat, name, desc, inputs, compute })` in the relevant `js/calcs/*.js` file; `compute(values)` returns `{ results, charts, tables, steps }` and the app renders the rest.
