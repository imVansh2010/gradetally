// Builds everything that ships from bookmarklet.js and index.template.html:
//
//   index.html            the landing page, with the bookmarklet on the button
//   bookmarklet.min.js    the minified bookmarklet, pure ASCII
//   bookmarklet.raw.txt   the javascript: URL, for pasting into a bookmark
//
// Two rules here were learned the hard way:
//
// 1. A javascript: URL is PERCENT-DECODED before the browser runs it, so a raw
//    "%" followed by two hex digits turns into some other character and the
//    script dies with nothing on screen. `n % 10 === 0` did exactly that. Every
//    "%" is escaped as %25, and the finished URL is decoded and checked.
//
// 2. The URL is forced to pure ASCII first, because non-ASCII characters get
//    re-encoded on the way in. They only occur inside string literals, where a
//    \uXXXX escape means the same thing.
//
// Run with: node build.js
var fs = require('fs');
var child = require('child_process');

function fail(msg) {
  console.error('build failed: ' + msg);
  process.exit(1);
}
function mustParse(code, label) {
  try {
    new Function(code);
  } catch (e) {
    fail(label + ' is not valid JavaScript - ' + e.message);
  }
}

// ---------------------------------------------------------------- 1. version
// GTVER is the only hand-written version. The page gets it from here, so the
// update notice can never compare against a number someone forgot to bump.
var version = (fs.readFileSync('bookmarklet.js', 'utf8').match(/var GTVER='([^']+)'/) || [])[1];
if (!version) fail('GTVER not found in bookmarklet.js');

// ----------------------------------------------------------------- 2. minify
// One shell string, so this works the same in cmd.exe, PowerShell and bash. The
// major version is pinned so that a new terser cannot change the output unseen.
var t = child.spawnSync(
  'npx --yes terser@5 bookmarklet.js --compress passes=2 --mangle --format ascii_only -o bookmarklet.min.js',
  { stdio: 'inherit', shell: true }
);
if (t.status !== 0) fail('terser exited with code ' + t.status);

var js = fs.readFileSync('bookmarklet.min.js', 'utf8').trim().replace(/^javascript:/, '');
if (/[^\x20-\x7E]/.test(js)) fail('bookmarklet.min.js is not plain ASCII');
mustParse(js, 'bookmarklet.min.js');

// -------------------------------------------------------------------- 3. URL
var url = 'javascript:' + js.replace(/%/g, '%25');
var decoded = decodeURIComponent(url).slice('javascript:'.length);
if (decoded !== js) fail('decoding the URL did not give the bookmarklet back');

// ------------------------------------------------------------------- 4. page
// The notes in the template are for whoever edits it, so HTML and CSS comments
// stay out of what visitors download.
var page = fs.readFileSync('index.template.html', 'utf8')
  .replace(/<!--[\s\S]*?-->\n?/g, '')
  .replace(/<style>[\s\S]*?<\/style>/, function (css) {
    return css.replace(/[ \t]*\/\*[\s\S]*?\*\/\n?/g, '');
  })
  .replace(/\{\{VERSION\}\}/g, version);
if (page.indexOf('{{') !== -1) fail('a template placeholder was left unfilled');
if (page.indexOf('content="' + version + '"') === -1) fail('the version did not reach index.html');

var anchor = '<a id="gradetally-bookmarklet" class="drag-btn" href="#"';
if (page.split(anchor).length !== 2) fail('expected one bookmarklet button in index.template.html');
var button = anchor.replace('#', function () {
  return url.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
});
// A function, not a string: the bookmarklet contains "$&", which a string
// replacement would expand into the matched text.
page = page.replace(anchor, function () { return button; });
if (page.indexOf(button) === -1) fail('the bookmarklet URL was not injected intact');

fs.writeFileSync('index.html', page);
fs.writeFileSync('bookmarklet.raw.txt', url + '\n');

console.log('GradeTally v' + version);
console.log('bookmarklet.raw.txt : ' + url.length + ' chars');
console.log('index.html          : ' + page.length + ' bytes');
