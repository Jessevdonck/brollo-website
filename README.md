# Brollo website

The download page of [Brollo](https://github.com/Jessevdonck/brollo). It is plain HTML, CSS and JavaScript, without a
build step.

- `site` has the page. Open `site/index.html` in a browser to see it.
- `site/config.js` has the download address and the amounts. The page asks GitHub for the
  latest version and its file, and uses the fixed address if that fails.
- `.github/workflows/site.yml` puts `site` on GitHub Pages after every change on `main`.
- [Sources of the photos, videos and sound](site/SOURCES.md)

## License

The code has the [MIT license](LICENSE). That does not cover the photos, videos and sound in `site`: those have
[their own sources and licenses](site/SOURCES.md).
