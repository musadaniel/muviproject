# Teaching Anticommunism in America

This is a standalone bilingual site within the MuViProject repository. From the repository root, run `node taca/build.mjs` to generate the static site in `taca/dist/`. It has no package dependencies.

The host publishes the checked-in static files under `taca/` at [muviproject.com/taca/](https://muviproject.com/taca/). From the repository root, regenerate and copy those files before committing a site update:

```sh
TACA_BASE_PATH=/taca node taca/build.mjs
cp -R taca/dist/. taca/
```

When deleting a published page, remove its previously generated folder as well. Keep the editable source in `build.mjs`, `content/` and `public/`.

## Content

- Edit `content/archive.mjs` for the archive. Set an ISO date when the source gives a reliable date, provide both summaries, and keep each entry's ID stable.
- Edit `content/board.mjs` for the board. Portraits in `public/images/board/` use the corresponding member IDs.
- Page templates and the legacy Wix route map are in `build.mjs`. The donation button and payment-related legacy routes point to the existing Wix site. Before a production domain cutover, confirm a donation destination that will remain live.
- The three editorial illustrations are generated and labeled in the site. Board portraits come from the supplied ZIP. Archive entries link to their original materials.
