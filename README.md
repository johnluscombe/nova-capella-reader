# Capella Reader

A separately installed Nova reader for native Capella complex SLC and detected
GEC/GEO TIFF products. The plugin ID is `nova.capella-reader`; opened products
declare `productType: "capella"`.

The plugin owns product recognition, decoding, acquisition metadata, coordinate
interpretation, and numerical meaning. Nova supplies generic previews,
statistics, histograms, pixels, slices, polygons, color scales, and exports
through its injected scientific toolkit. Native TIFF files can be saved
unchanged; display exports remain available. Native cropping is unsupported.

## Build and install

Use Node 24 or newer:

```sh
npm ci
npm test
```

Copy or symlink the entire `dist` directory into
`<userData>/plugins/capella-reader`, then restart Nova. For macOS
**development mode**, that directory is normally
`~/Library/Application Support/Nova-development/plugins/`. Installed Nova uses
`~/Library/Application Support/Nova/plugins/`. `NOVA_DEV_PROFILE` can override
the development profile location.

Alternatively, from Nova's app repository:

```sh
NOVA_DEV_PLUGINS_DIRECTORY=../nova-capella-reader/dist npm run dev
```

Symlink each plugin into the development profile to use multiple plugins at once.
Rebuild a plugin and restart Nova after changes.

The default `parameters.python: "auto"` uses Nova's Python service to prepare
this plugin's `requirements.txt`. You can configure an existing virtual
environment's Python executable in the installed `plugin.json`. Set
`managedDependencies: false` only if that interpreter already has the required
NumPy, Pillow, and rasterio packages. SarPy and SARkit are not required.

## Tests and examples

```sh
npm test
NOVA_SCIENTIFIC_TOOLKIT=/path/to/nova/src-electron/electron-assets/scientific/backend \
  /path/to/venv/bin/python scripts/test-python.py
```

Python suites exercise complex source values, detected/geocoded data, masks,
coordinates, metadata, validation, and bounded reads against Nova's generic
toolkit. The TypeScript entry imports only SDK types, with host services injected
at initialization. The Python toolkit follows the matching Nova prerelease; it
is not a separately versioned Python SDK.

The TypeScript SDK remains pinned to its local 0.1.0 archive. Nova's
`npm run sdk:refresh` refreshes adjacent SDK consumers.

See [supported products and limitations](docs/capella.md) and the
[synthetic examples](examples/data/README.md). These fixtures contain no real
acquisitions and do not establish complete vendor interoperability.
Old unreleased scenarios using `nova.capella` should have their images added again.

This is a local repository with no remote or publication configured.
