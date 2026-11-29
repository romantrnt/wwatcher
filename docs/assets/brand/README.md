# Roman’s supplied brand assets

Both original JPGs are retained in `../brand-originals/`. Derived files use original pixels only: crop, connected background alpha, scaling and composition; no redraw or generated replacement.

- `native/desktop/icon.png`: 512px RGBA launcher tile.
- `native/desktop/icon.ico`: 16/24/32/48/64/128/256px Windows icon.
- `native/android/res/`: legacy launcher densities and Android 26+ adaptive resources. Manifest reference: `@mipmap/ic_launcher`.
- `character.png`: extracted original character, for lockups.
- `github-banner.png`: 1280×640 character plus original angular wordmark.
- `lockup-transparent.png`: transparent horizontal composition.
- Web/native wordmarks: `../../../public/brand/wordmark-white.png`, `wordmark-black.png`; black is a tint of the same original alpha, not redrawn lettering.

Package integration belongs to the native executor. These resources do not change application ID, update identity, signing or release metadata. Source IDs, dimensions, sizes and SHA256 are recorded in manifest.json.

## GitHub README final composition

Use `lockup-dark.png` for a dark background and `lockup-light.png` for a light background in a `<picture>` element. Both are transparent 1280×512 composites of the extracted original character and the supplied angular wordmark. Light changes only the original wordmark ink to black; it does not redraw lettering. `github-banner.png` is an older opaque banner and is not the requested README lockup.
