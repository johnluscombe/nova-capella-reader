# Capella: embedded product identity and native TIFF samples

## What the package contains

Capella products may include a TIFF/Cloud Optimized GeoTIFF, extended JSON, a STAC
item, browse imagery, and other companion assets. The actual measurement is not
necessarily the preview PNG. Native SLC retains complex amplitude and phase;
GEC/GEO are detected, geocoded products. GEC is ellipsoid-corrected; GEO is
terrain-corrected by the producer. Nova does not perform that correction itself.
See the [vendor product overview](https://support.capellaspace.com/what-sar-imagery-products-are-available-with-capella)
for that product distinction.

```text
Measurement TIFF / COG
├── Image sample band, tiles/strips, dtype, and mask/NoData information
├── GeoTIFF CRS and affine transform where present
└── TIFFTAG_IMAGEDESCRIPTION JSON / GDAL tags
    ├── product_type: SLC / GEC / GEO
    ├── satellite / platform
    └── collect.image: dimensions, sample spacing, geometry, scale factors

Companion JSON/STAC/browse assets are separate files, not extra TIFF bands.
```

The TIFF byte layout, tile/strip decompression, and GeoTIFF primitives are decoded
by Rasterio/GDAL. The plugin owns Capella identity, product interpretation, and
constraints. It reuses Nova's built-in Raster `GeoTiffReader` for bounded I/O;
it does not contain an independent TIFF codec.

## Recognition and metadata precedence

[`provider.py`](../../backend/provider.py), `matches()`, excludes HDF5 paths,
opens the raster, and calls
[`native_slc.py`](../../backend/readers/native_slc.py), `tiff_metadata()`.
That function:

1. Reads default GDAL tags and `sar` namespace tags, including GDAL's alternate
   namespace/key representation.
2. Parses `TIFFTAG_IMAGEDESCRIPTION` as JSON when it begins with an object.
   `json_object()` bounds this to 5 MiB and requires an object.
3. Handles STAC-style `properties` for generic metadata, and recognizes native
   Capella identity only when root `product_type` is SLC/GEC/GEO and either a
   `collect` object exists or satellite/platform begins with CAPELLA.
4. Returns flattened `{...root, ...collect, ...collect.image}` metadata: image
   fields override collection/root fields of the same name.

**This recognition path reads embedded tags, not companion files.** It does not
follow STAC asset URLs or automatically open adjacent JSON to identify an otherwise
ordinary TIFF. Host-level attachment/ZIP association can add companion metadata,
but that is a separate workflow and must not be mistaken for this product probe.

## Complex SLC path

`open_tiff()` dispatches SLC to its `VendorTiff` implementation, which combines
`NativeSlc` interpretation with the host Raster `GeoTiffReader`:

- complex reads are explicitly enabled;
- exactly one TIFF band must exist and be genuinely complex;
- an amplitude browse band or a separate amplitude/encoded-phase layout is not
  silently treated as an I/Q measurement;
- supplied rows/columns annotations must match actual raster dimensions;
- source orientation is preserved without rotation, transpose, projection, or
  sample-spacing-driven resampling.

The underlying raster reader supplies bounded reads and validity handling.
`SourceAdapter` marks the source complex, so amplitude, real/imaginary, phase,
power, and other supported display scalings operate on complex DN. Supplied
`scale_factor`, calibration annotations, and GeoTIFF scale/offset metadata are
not automatically applied as physical radiometric calibration.

`NativeSlc.axes()` requires `image_geometry.type == "slant_plane"` and finite
positive `pixel_spacing_row/column`. It exposes relative Azimuth distance and
Slant-range distance in meters, both starting at sample zero. These are not
absolute range or map coordinates. Missing/unsupported geometry retains pixel
axes even if some numeric spacing field exists.

## Detected GEC/GEO path

`open_tiff()` dispatches GEC/GEO to
[`CapellaDetectedReader`](../../backend/readers/capella_detected.py). It constructs
a host `GeoTiffReader` restricted to GTiff, verifies Capella kind, requires one
real detected band, and checks any annotated dimensions against the raster.

`read()` requires image index zero and delegates positive-stride source windows
to the raster reader. NoData and validity masks are honored by that dependency;
valid zero samples remain distinct from masked values. Samples are stored detected
DN, not complex amplitude or newly calibrated sigma-zero. The adapter uses the
detected path so numerical operations do not square them again.

Map axes delegate to the raster reader's supported pixel-center affine/CRS
interpretation. This is reading producer georeferencing, not geocoding SLC or
running DEM terrain correction. If the underlying transform/CRS is unsupported,
physical axes remain unavailable rather than guessing labels.

## Raw metadata and output

The summary combines product type, source interpretation, georeferencing,
acquisition, and selected embedded annotations. `raw_metadata()` inventories the
Rasterio profile, default/namespaced dataset tags, and each band's tags and
description. It does not dump pixels or follow remote assets. Companion JSON
attached by Nova is separate from this embedded metadata extraction.

Both native paths set `supportsCrop=False`; regenerating valid vendor annotations
for a crop is not implemented. Display-raster exports are visual derivatives;
unchanged source copying does not create a new Capella acquisition package.

## Tests and references

- [Complex SLC tests](../../tests/python/native-slc-reader.test.py),
  [detected tests](../../tests/python/capella-detected-reader.test.py),
  [metadata tests](../../tests/python/raw-metadata.test.py), and
  [worker tests](../../tests/python/worker.test.py).
- [Synthetic inventory](../../examples/data/README.md) and [user scope](../capella.md).
- [Capella product overview](https://support.capellaspace.com/what-sar-imagery-products-are-available-with-capella)
  and [Capella's own reader](https://github.com/capellaspace/capella-reader), which
  documents embedded SLC metadata. These describe the ecosystem, not a guarantee
  that Nova implements every Capella product or metadata revision.

A similarly named TIFF, matching extension, or nearby STAC JSON is insufficient
to establish a supported native measurement. Add a fixture and explicit decoding
rules before accepting a new encoding or multiband package layout.
