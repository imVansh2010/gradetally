# GradeTally

A bookmarklet that calculates hypothetical grades on StudentVUE. Click it on a
class gradebook and a panel opens over the page. Add an assignment, change a
score or adjust a category weight, and the projected grade updates as you type.
It all runs in your tab, and your grades aren't saved or sent anywhere.

GradeTally is an independent project. It is not affiliated with, endorsed by, or
sponsored by Edupoint Educational Systems.

## Using it

1. Open <https://gradetally.vercel.app/> on a laptop or desktop.
2. Drag the GradeTally button onto your bookmarks bar. If the bar is hidden,
   `Ctrl + Shift + B` shows it (`⌘ + Shift + B` on a Mac).
3. Open a class gradebook in StudentVUE and click the GradeTally bookmark.

It has to run from a bookmarks bar, so it doesn't work on phones or tablets.

## How the grade is worked out

GradeTally always computes two totals and shows both at the top of the panel:

- **Total points**: total earned divided by total possible.
- **Weighted**: each category's own percentage, averaged by the category weights.

The toggle picks which one drives the big number. If the class has any category
weights, the panel opens on **weighted**, because that's how the class is
actually graded and total points can make the grade look better than it is. If
the page has no weights, it opens on total points. A category with a 0 or blank
weight is left out of the weighted total.

The numbers come from the **Points** column. Synergy (the system behind
StudentVUE) also prints a **Score** column, and the two can disagree because of a
late penalty, extra credit, or a rubric on a different scale. Points are what the
grade adds up, so Score is only read when there is no Points column.

An assignment with no score yet is listed but not counted. A blank means "not
graded", and counting it as a zero would wreck the grade.

If the Points column says "Dropped", that score is left out of both totals. The
assignment stays in the list with its score crossed out and a "Dropped" label, so
you can see why it isn't counting, and the line under the big number says how many
are dropped. Click "Include" on that row to count it in the
projected grade, and "Drop" to leave it out again. On a page with no Points column, GradeTally
looks for the word in the Score column.

Letter cut-offs sit on half points: 92.5% is an A, 89.5% is an A-, and so on.
Grades get rounded to the nearest whole percent before they get a letter, so a
92.5 belongs with the 93s.

### Finding the gradebook

Schools run different versions of StudentVUE, so GradeTally doesn't assume much
about the markup. It looks through tables, ARIA grids and row groups in every
frame it can read, scores each one on how much it looks like a gradebook, and
parses the winner. Weights come from the "Grade Calculation Summary" table, or
failing that, from text on the page like "Homework - 30%".

### Why it reads the screen

Synergy keeps the same assignment list in memory, so I ran a probe on a live
class to see if reading that would be more exact. On my district's portal it
wouldn't be. The computed grade object (`AssignmentsGridWhatIfCalcObject`) is
never built, because Synergy withholds its own what-if calculator from classes on
an "interpretation scale". What's left is the assignment grid, and its rows hold
the same display strings the page shows (`"10 out of 10.0000"`,
`"11.0000 Points Possible"`). That would mean parsing the same strings through a
less proven route, so GradeTally sticks with the page.

### Known limit: 100 assignments

StudentVUE's grid shows 100 assignments per page (`paging: {enabled: true,
pageSize: 100}`). In a class with more than that in one grading period, GradeTally
would only see the first page and the total would be wrong. It can't fetch page 2
because it makes no network requests, and it can't reliably tell that a page 2
exists. No class I've seen comes anywhere near 100, so I've left it as a
documented limit.

## Tech stack

Plain JavaScript, HTML and CSS, with no frameworks, dependencies or server.

- **Bookmarklet**: one file of vanilla JavaScript. The panel is built with DOM
  APIs so the whole thing can be minified into a URL that runs from a bookmark.
- **Build**: plain Node with nothing to install. The one outside tool is terser,
  which `npx` fetches on the first run.
- **Hosting**: a static `index.html` on Vercel.
- **Tests**: a local Node harness (`mktest.js`, not in this repo) that runs
  against both the source and the shipped build.

## Files

Edit these:

- `bookmarklet.js`: the whole bookmarklet, meaning page parsing, grade math and
  the panel.
- `index.template.html`: the landing page. The build fills in the bookmarklet URL
  and the version.
- `build.js`: the build script.
- `make-favicon.js`: draws the logo into the three icon files. To change the icon,
  edit the numbers at the top and run it again.
- `robots.txt`, `sitemap.xml`: served as they are. `robots.txt` allows everything,
  since Google has to be able to fetch the favicon files, and points to the
  one-page sitemap.

Don't edit these, they're generated:

- `index.html`: the built page with the bookmarklet inside. This is the file
  that's live at <https://gradetally.vercel.app/>.
- `bookmarklet.min.js`, `bookmarklet.raw.txt`: the minified code and the URL made
  from it. Not committed.
- `favicon.ico`, `favicon-192.png`, `apple-touch-icon.png`: the icons, from
  `node make-favicon.js`. These are committed because browsers and search engines
  fetch them.

## Build

You only need Node. There is no `package.json`.

```bash
node build.js
```

Run it after editing `bookmarklet.js` or `index.template.html`. It minifies the
bookmarklet, turns it into a URL, strips the template's HTML and CSS comments,
and writes `index.html`. To deploy, push the rebuilt `index.html` and Vercel
serves it.

The build won't write anything unless the URL decodes back to the exact code it
started from. Browsers percent-decode a `javascript:` URL before running it, and I
once shipped a dead bookmarklet because of that.

## Shipping an update

A bookmarklet can't update itself. Its URL is copied into the bookmarks bar when
you install it, and no page is allowed to change a bookmark afterwards. To get a
new version, you have to drag the button up again.

The landing page can at least tell you when that's needed. When you drag the
button or copy its link, the page saves its version number in `localStorage`. If a
later visit finds a different version, the install card says so, and dragging the
button again clears the message. Nothing is sent anywhere. The record belongs to
one browser, so someone who installed in a different browser, or never comes back
to the site, won't see it.

The page also checks the key used before the project was renamed, so bookmarks
from back then still get the message.

To release a version, change `GTVER` at the top of `bookmarklet.js` and run
`node build.js`. That's the only place the version is written. The build copies it
into the page, and the panel shows it in its footer.

The panel footer also has a "Not working? Update it" link to the site, for anyone
whose copy is misbehaving. The panel can't check for updates itself without making
a network request every time it opens, and I don't want it to do that.

## The whole schedule

When you click Grade Book, the first page lists every class with its current mark.
It's the only page in the portal that shows more than one class, so GradeTally
turns it into an overview with the period, course and mark on one line each.

It doesn't read weights, a grade or a class name there, because no single class is
open. An early version treated that page as a gradebook and got it badly wrong: it
merged the weights of all eight classes, made up a 100% grade, and said "nothing
is posted for this class yet" with no class open.

GradeTally only treats a page as the class list if it finds at least two classes
marked up the way that page does it: `data-guid` groups holding a `.course-title`
and a `span.mark`. None of that appears on a class gradebook, so the two can't be
mixed up. To try what-ifs, open a class, let it load, and click the bookmark
again.

## Off StudentVUE

If you open the panel on any other site, it shows how to get back to a gradebook
instead of an empty calculator. It recognizes the portal by things the portal
writes itself: the hostname, page title, globals, element ids and script names.

The portal always lists an advisory class, and names it in the page data before
you've picked anything. GradeTally never uses that name, since it isn't the class
on screen. With no class open the panel says "No class selected". A class with
nothing posted yet still shows its own name.

## Search and structured data

The `<title>` and `meta description` in `index.template.html` are written for
search results. The title is the tool's name plus what it is ("Grade Calculator").
The description is 152 characters, which fits in the roughly 155 Google shows.

**Neither one names the portal, and that's a rule.** StudentVUE is Edupoint's
registered mark, and using it to describe this product would turn it into a search
hook for someone else's tool. The body text can name it to say what GradeTally
works with. The title, description, Open Graph and Twitter tags, and structured
data (including `alternateName`) can't. Keep new metadata to the same rule.

None of that text should suggest the real grade changes, either. It says what the
grade *would be*, and the structured data spells out that the real one is never
touched.

The canonical link points to `https://gradetally.vercel.app/` so Vercel's
per-deployment URLs don't compete with it.

The favicon is a set of real files because Google won't use an SVG or a `data:`
URI in search results. When the icon was an inline SVG, it looked fine in a tab and
showed up as the default globe on Google. `favicon.ico` is the path browsers ask
for by default, `favicon-192.png` is the one Google reads (it wants something
larger than 48x48), and `apple-touch-icon.png` is a full-bleed 180px tile because
iOS fills transparent corners with black. Keep their URLs the same, since Google
may ignore a favicon that moves.

The head also has the Google Search Console verification tag. Google checks it
again from time to time, so deleting it un-verifies the site.

The structured data has two nodes, a `WebSite` and the `SoftwareApplication` it
describes. It has no `aggregateRating` or `review` because there aren't any real
ones, and inventing them breaks Google's guidelines.

## Analytics

The landing page uses Umami Cloud for cookieless pageviews, plus an event when
someone drags the button or uses a copy button. The bookmarklet itself has no
analytics.

These settings keep test traffic out of the numbers. The switches are Umami's own,
and a small inline script above its tag flips the last one:

- `data-domains="gradetally.vercel.app"` on the script tag means only the live site
  reports. Localhost, `file://` and preview deployments send nothing.
- `data-do-not-track="true"` respects the browser's Do Not Track setting. Remove it
  if you need to count every visit.
- `localStorage['umami.disabled']` switches tracking off for one browser. Automated
  browsers (`navigator.webdriver`) set it themselves. To set it by hand, open the
  live site once with `?no-analytics` in the URL. `?analytics-on` undoes it.

So test on localhost or a preview URL, and if you have to test on the live site,
open it with `?no-analytics` first.

## Test

The test harness runs against both the readable source and the built file:

```bash
node mktest.js                           # the readable source
node mktest.js bookmarklet.min.js -min   # the shipped build
```

It isn't in this repo. Each run writes a set of `test-run*.html` pages. Open one in
a browser and it lists its checks, ending in `ALL CHECKS PASSED` or a list of
failures.

The fixtures are all written by hand:

- `test-gradebook.html`, `-2` and `-3` are plain gradebook tables: weighted,
  unweighted, and with ungraded assignments.
- `test-gradebook-4.html` has Score and Points columns that disagree. The panel has
  to read Points and open on weighted, even though the page's own grade matches
  total points. It also has a cell reading `11.0000 Points Possible`, which is an
  ungraded assignment and not 11 out of 11.
- `test-gradebook-devexpress.html` copies the structure of the real portal, with
  the header row in a separate table and the weights in a hidden panel.
- `test-gradebook-dropped.html` marks scores as dropped in several ways, and has an
  ordinary assignment with "Dropped" in its name that still has to count.
- `test-empty.html` has text that looks like scores but no gradebook. It has to
  come back with zero rows.
- `test-foreign.html` isn't the portal at all, so only the guide should show.
- The built `index.html` is tested the same way. The parser once found four fake
  assignments and an 88% grade in it.

**Never use a real gradebook page as a fixture.** A saved copy is a student's
education record. Every capture, and every fixture built from one, has been
deleted from this project. If you need to cover new markup, copy the structure by
hand and make up the names, ids and scores.

## License

None chosen yet. Until one is added, all rights are reserved.
