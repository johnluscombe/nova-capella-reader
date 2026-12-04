<img src="public/icons/nova-capella.png" alt="Nova Capella icon" width="96" height="96" />

# Capella Reader

[![CI](https://github.com/johnluscombe/nova-capella-reader/actions/workflows/ci.yml/badge.svg)](https://github.com/johnluscombe/nova-capella-reader/actions/workflows/ci.yml)
[![Coverage](/../coverage/coverage.svg)](/../coverage/coverage-summary.json)

**Inspect Capella imagery from complex samples to map grids.**

Open **native Capella SLC, GEC, and GEO TIFF products** in
[Nova](https://github.com/johnluscombe/nova), with embedded or companion JSON
metadata shown alongside the image. Keep the source quantities and
coordinate context visible while you explore.

![Product opened in Nova with scientific image tools](docs/images/reader.png)

Synthetic Capella-layout GEO data with projected axes, metadata, and regional
analysis controls. No Capella acquisition is included.

## What you can do

- Recognize supported Capella products from embedded TIFF metadata.
- Inspect source values, raw metadata, slices, histograms, and polygon statistics.
- Apply display scaling and color palettes without changing the source samples.

| Product       | What you can explore                                                               |
| ------------- | ---------------------------------------------------------------------------------- |
| **SLC**       | Stored complex DN, amplitude/phase views, and supported slant-plane distance axes. |
| **GEC / GEO** | Detected source quantities, NoData handling, and supported map coordinates.        |

## Add it to Nova

1. Obtain the built plugin directory (`dist/` when building from source).
2. In Nova, open **Home → Settings → Plugins → Open Plugins Folder**.
3. Copy the **entire directory** into its own subdirectory there, then restart Nova.
4. Use **Add Image** or drag a supported product into the workspace.

Nova manages the Python interpreter and this plugin's dependencies. The first
use may require network access to prepare them; users do not need to configure
a Python virtual environment. Advanced interpreter overrides are described in
the [development guide](docs/development.md).

Keep companion JSON metadata with the TIFF, or import a ZIP containing both.

## Scope

Calibration factors are reported but not automatically applied. Unsupported
geometry falls back to pixel indices. Native cropping and new Capella acquisition
package creation are unavailable; display export and unchanged source copying
are supported. See [product scope](docs/capella.md) and
[synthetic examples](examples/data/README.md).

## Build and try locally

Use Node.js 24 or newer:

```sh
npm ci
npm run build
```

Then, from a matching Nova checkout:

```sh
NOVA_DEV_PLUGINS_DIRECTORY=../nova-capella-reader/dist npm run dev
```

Restart Nova after rebuilding a plugin. The vendored SDK archive allows a
standalone build without an adjacent SDK checkout.

## Learn more

- [Developer format guides: file structures and reader parsing](docs/formats/README.md)
- [Development, testing, coverage, and screenshot regeneration](docs/development.md)
- [Synthetic example products](examples/data/README.md)
- [Nova plugin documentation](https://github.com/johnluscombe/nova/blob/main/docs/image-plugins.md)

The coverage badge reports this repository's TypeScript and Python test coverage;
it does not measure format completeness or include Playwright GUI execution.
