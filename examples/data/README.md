# Capella example products

These synthetic fixtures may be redistributed with Nova and contain no real
acquisitions. Install Capella Reader before opening the native products.

Open `capella/synthetic-capella-slc.tif`, `synthetic-capella-gec.tif`, or
`synthetic-capella-geo.tif` for complex SLC, detected GEC, and geocoded GEO data.
Regenerate all three from this repository with:

```sh
python examples/data/capella/generate-capella.py
```

The generator requires NumPy and rasterio and runs without downloads.

## Native Capella SLC

`capella/synthetic-capella-slc.tif` contains deterministic complex samples: at row
2, column 3, the value is `4 + 4j`. Its metadata includes calibration factors that
are deliberately left unapplied. This is a minimal synthetic fixture, not a
vendor-certified product. See [Capella support](../../docs/capella.md).
