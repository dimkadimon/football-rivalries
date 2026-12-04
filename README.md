# Football Rivalries

An interactive network visualiser that shows football teams as nodes and rivalries as links. The thicker the link, the bigger the rivalry.

Everything lives in **one file, `index.html`**: no server, no build step, no external libraries or fonts. Open it in a browser and it works offline.

**Live site:** <https://dimkadimon.github.io/football-rivalries/>

Nine datasets are included:

| Tab | Competition | Teams | Rivalries | List |
| --- | --- | ---: | ---: | --- |
| Premier League | England, 2026–27 | 20 | 57 | Clubs in the 2026–27 league |
| La Liga | Spain, 2026–27 | 20 | 37 | Clubs in the 2026–27 league |
| Ligue 1 | France, 2026–27 | 18 | 16 | Clubs in the 2026–27 league |
| Bundesliga | Germany, 2026–27 | 18 | 21 | Clubs in the 2026–27 league |
| Serie A | Italy, 2026–27 | 20 | 23 | Clubs in the 2026–27 league |
| Argentina | Liga Profesional, 2026 | 30 | 24 | Clubs in the 2026 league |
| Brazil | Série A, 2026 | 20 | 22 | Clubs in the 2026 league |
| World clubs | Top 30 clubs in the world | 30 | 72 | Opta Power Rankings, 22 Nov 2026 |
| International | Top 30 national teams | 30 | 59 | FIFA men’s ranking, 18 Nov 2026 |

206 teams and 331 rivalries in total.

## How to use it

1. Open `index.html` in any modern browser (double-click it, or serve the folder with any static server).
2. Pick a competition from the tabs at the top.
3. Type a team name in the **Team** box (press `/` to jump to it from anywhere). It searches all 206 teams as you type: part of a name, a three-letter code, a city or a competition, with or without accents, and abbreviations such as “man u”. A club that is in more than one competition (Inter Milan, for example, is in both Serie A and World clubs) has a button for each: click the one you want, or use the left and right arrow keys to choose it. The team and its rivals are highlighted, everything else fades, and the side panel lists every rivalry with a short note. Picking a team from another competition switches to it.
4. Click a team to see its description: national teams show their flag and clubs show a crest in the club’s colours.
5. Click a line between two teams (or a row in **Biggest rivalries**) to open the rivalry: its story and, where a public match record has it, the head-to-head record of the two teams in every competition (played, wins, draws, losses, goals, the year they first met, the last meeting). The rival list of a team shows the same record on one line.
6. Hover a team or a line to preview it, click to pin it, drag a team to rearrange the picture, scroll or pinch to zoom, drag the background to pan.
7. Use **Min intensity** and the three colour chips to hide the rivalries you are not interested in.
8. Switch between the **Force** and **Geography** layouts. Geography draws an outline of the map (the country and its neighbours, or the whole world for the two world lists) and places each team by its stadium, or by its capital city for national teams.
9. **Fit** re-centres the picture, **Reset** puts everything back (filters, layout, dragged teams), **Export PNG** saves a 2× image of the current view with a title and a legend.

The address bar follows the competition (`index.html#bundesliga`), so you can link to one and use the browser’s Back button to return to the previous one.

## How the visualiser works

### Data

Each dataset is a plain object in `src/data/`:

```js
module.exports = {
  key: 'laliga',                       // URL hash and export file name
  tab: 'La Liga',                      // tab label
  title: 'La Liga rivalry graph',      // page and export title
  season: '2026–27 season',
  unit: 'club', unitPlural: 'clubs',
  typeLabels: { derby: 'Local derby', historic: 'Historic', modern: 'Modern' },
  source: '…', about: ['…', '…'],      // side panel text
  nation: true,                        // only for national teams: they show a flag instead of a crest
  nodes: [ { id: 'RMA', name: 'Real Madrid', full: 'Real Madrid',
             color: '#FFFFFF', ring: '#00529F', ink: '#0B1E3A',   // node fill, outline, code colour
             pattern: 'sash', pc: '#00529F',                      // optional kit pattern for the crest: stripes, hoops, halves, sash, band, belt
             aka: ['Real Madrid CF'],                             // optional other names for the search
             club: 'real-madrid',                                 // optional: links the same club across datasets
             lat: 40.4531, lon: -3.6883,                           // stadium, or capital city for nations
             region: 'Community of Madrid',
             outside: ['…'] } ],                                 // rivals not in this dataset
  links: [ { a: 'RMA', b: 'BAR', w: 10, type: 'historic',         // intensity 1–10, kind of rivalry
             name: 'El Clásico', note: 'One sentence of context.' } ]
};
```

`tools/validate-data.js` checks every dataset (unique ids, known teams, no duplicate pairs, weights 1–10, valid types, notes present, colours and coordinates well formed, a flag for every national team, a map outline, consistent head-to-head records) and `tools/build.js` inlines the data, the flags (`src/flags.js`), the map and the records into `index.html`.

The emblems are inline SVG, so the page still makes no network requests: national teams show their flag and clubs show a generated crest in their kit colours. A club that has a real logo file can show it by setting `logo` to a data URI on its node.

### Graph model

When a dataset is selected the app copies its teams into graph nodes and its rivalries into links, summing each team’s rivalry weights (`total`) and counting its links (`degree`). Nodes with no visible link are marked as having no rival in the dataset.

### Scales

- **Edge thickness** = `0.5 + 0.105 × intensity²` px, so a 10 is about eight times thicker than a 3.
- **Edge opacity** = `0.20 + 0.055 × intensity`.
- **Node radius** = `17 + 0.16 × total rivalry intensity`, so the most hated teams are the biggest.
- **Edge colour** shows the kind of rivalry: red for a local (or regional, or domestic) derby, amber for a historic grudge, blue for a modern one. The labels change per dataset.

### Force layout

The default layout is a small hand-written force simulation (no D3). Each step:

1. every node is pulled gently towards the centre of the stage;
2. every pair of nodes repels each other (inverse-square repulsion);
3. every visible rivalry acts as a spring whose rest length is shorter for bigger rivalries and whose strength grows with intensity; the team with more rivalries moves less;
4. velocities are damped and the positions updated;
5. overlapping nodes are pushed apart so circles and labels stay readable.

It is run for 420 steps before the first paint, then animated while the user interacts (dragging a node, changing a filter, resizing the window). A dragged node is pinned where it is dropped until **Reset**.

### Geography layout

Each team has the latitude and longitude of its stadium (for national teams, the capital city). These are projected into the stage, then relaxed with the same collision step so that clubs in one city (the London clubs, for example) sit side by side instead of on top of each other. For the two world datasets the projection is blended with the rank order of the coordinates, so a dense continent is not squashed into a corner by one distant outlier.

Behind the teams the layout draws an outline of the map, projected the same way, so every team sits in its own country. A league dataset shows its host country in a lighter shade with the neighbouring countries around it; the two world datasets show every country. The outline is schematic: it is stretched to fill the window the same way the teams are, and for the world datasets it follows the rank blend, so shapes are not to scale. The outlines are simplified country borders from [Natural Earth](https://www.naturalearthdata.com) (public domain), stored in `src/map.js` and generated by `tools/build-map.js`.

### Filtering and highlighting

The filters are a minimum intensity and one toggle per rivalry type. Changing either rebuilds the list of visible links, hides the rest, marks teams that are left without a rival, and lets the layout re-settle. Hovering or selecting a team highlights it and its neighbours; hovering or selecting a link highlights its two teams and shows the intensity badge in the middle of the line.

### Side panel

With nothing selected the panel lists the twelve biggest rivalries, explains how to read the graph and describes the dataset. With a team selected it lists that team’s rivalries (strongest first, each with its note) and its rivals outside the dataset. With a rivalry selected it shows the note, an intensity meter, the head-to-head record when there is one, and buttons to jump to either team. Every list item is clickable and keyboard-focusable. The emblem of each team (its flag, or its crest) appears beside its name in the panel, in the hover tooltip and in the search results.

### Head-to-head records

Selecting a rivalry shows what the two teams have done against each other in every competition: matches played, wins for each side, draws, goals, the year and date of their first meeting and the score of their last meeting. The rival list of a selected team shows the same record on one line, from that team’s point of view, and the tooltip of a line shows it with the year of the first meeting.

The records are computed by `tools/build-h2h.js` from public match results and stored in `src/h2h.js`:

| Source | Covers | Used for |
| --- | --- | --- |
| [11v11](https://www.11v11.com): the page of each English club with its record against the other | Every competition, league and cup and Europe, back to the 19th century | Premier League, and World clubs pairs from the same league |
| [Transfermarkt](https://www.transfermarkt.com): the match list of each pair of clubs | Every competition, from the first meeting to today | La Liga, Ligue 1, Bundesliga, Serie A, and World clubs pairs from two different leagues |
| [martj42/international_results](https://github.com/martj42/international_results) | International matches, 1872 to 2026 | International |
| [football-data.co.uk](https://www.football-data.co.uk): top division of England, Spain, Germany, Italy and France | League matches, 1993–94 to 2026–27 | Only as a stand-in for a pairing that the two sites above do not have; the panel then says “Premier League only” and gives the years |

What is counted:

- The matches in the sources’ lists: league, cup and European ties. Neither site lists friendlies.
- A match is a win, a draw or a loss by its score after extra time. A cup tie decided on penalties is a draw, as in the official record of the match. 11v11 and Transfermarkt give it to the winner of the shoot-out instead, so their own totals can differ by a match or two. Transfermarkt gives no score for a few of those matches, and the panel says so when their goals are missing from the total.
- For English clubs the match list of the 11v11 page is used, checked against the totals of the page itself.

Rivalries with a record: Premier League 57 of 57, La Liga 37 of 37, Ligue 1 16 of 16, Bundesliga 21 of 21, Serie A 23 of 23, World clubs 69 of 72, International 59 of 59.

Argentina and Brazil have none. Transfermarkt’s lists for those two leagues are partial (they start in 1931 and 1985 and miss cup ties), so they cannot give a first meeting or a full record; the three Portuguese derbies in the World clubs list are left out for the same reason (its lists for them start in 1935).

To refresh the records (the downloaded files are not kept in the repository):

```sh
npm install --no-save playwright && npx playwright install chromium   # 11v11 and Transfermarkt answer only a real browser
node tools/fetch-h2h.js /tmp/h2h-src    # download the public results
node tools/build-h2h.js /tmp/h2h-src    # regenerate src/h2h.js
```

### Export

**Export PNG** serialises the current SVG (graph, title, legend strip), draws it to a canvas at 2× resolution and downloads it as `<dataset>-rivalry-graph.png`.

### Everything else

- One global scale factor keeps the graph legible in a small pane and redraws on resize.
- Every node is a focusable button: Tab to it and press Enter or Space to select it.
- Press `/` to jump to the team search box from anywhere.
- Under 900 px the side panel moves below the graph.
- The page has no network requests at all.

## Project layout

```
index.html            the built, self-contained visualiser (generated)
src/template.html     page structure and styles
src/app.js            application code
src/data/*.js         one file per dataset
src/flags.js          inline SVG flags of the national teams
src/map.js            simplified country outlines for the Geography layout (generated)
src/h2h.js            head-to-head records of the rivalries (generated)
tools/build.js        inlines src/ into index.html
tools/build-map.js    regenerates src/map.js from Natural Earth (only needed to change the map)
tools/h2h-config.js   which source covers which rivalry, and the club names the sites use
tools/fetch-h2h.js    downloads the public match results for the head-to-head records
tools/build-h2h.js    regenerates src/h2h.js from those results (only needed to refresh the records)
tools/validate-data.js  data checks
tools/smoke-test.js   browser test of the built page (optional, needs Playwright)
```

After editing anything in `src/`:

```sh
node tools/validate-data.js     # check the data
node tools/build.js             # rebuild index.html
```

The optional browser test:

```sh
npm install --no-save playwright
npx playwright install chromium
node tools/smoke-test.js
```

## Sources and caveats

- **Team lists** are the clubs in the 2026–27 league season for the six European leagues, the 2026 Liga Profesional (Argentina) and the 2026 Série A (Brazil), and the top 30 of the Opta Power Rankings (22 November 2026) and the FIFA men’s ranking (18 November 2026) for the two world datasets.
- **Rivalries** were compiled from the competitions’ own derby lists and from Wikipedia’s surveys of football rivalries (for example “Spanish football rivalries”, “German football rivalries”, “Clásicos del fútbol argentino”), cross-checked against fixture previews and the clubs’ histories.
- **Intensity is an editorial judgement, not a statistic.** It weighs how deep the animosity runs, how much the fixture matters to fans and how recently the teams have met. Club colours are the primary and secondary kit colours. Please open an issue if you disagree with a weight, a note or a missing rivalry.
- Only teams in the selected list appear, so famous derbies between a team in the list and a team outside it are missing. Select a team to see those rivals under “Outside the league”.
- **Map outlines** are from Natural Earth (public domain), simplified and stretched to fit the Geography layout. They are a guide to where the teams are, not a precise map.
- **Head-to-head records** are built from the public match lists named under “Head-to-head records” and are only as complete as those lists. They are not available for every rivalry, and a match played after the date in the source line is not in them.

## Licence

Released under the [MIT Licence](LICENSE).
