"""Capella metadata boundaries and conservative handling of unsupported geometry."""

from capella_test_support import ROOT
import importlib.util
import json
from pathlib import Path
import runpy
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch
import numpy as np
import rasterio
from readers import native_slc
from readers.capella_detected import CapellaDetectedReader

fixtures = runpy.run_path(str(ROOT / "examples/data/capella/generate-capella.py"))
spec = importlib.util.spec_from_file_location(
    "capella_validation_provider", ROOT / "backend/provider.py"
)
provider = importlib.util.module_from_spec(spec)
spec.loader.exec_module(provider)


class ValidationTests(unittest.TestCase):
    def test_embedded_json_limits_and_metadata_shapes(self):
        with patch.object(native_slc, "MAX_JSON", 8):
            with self.assertRaisesRegex(ValueError, "exceeds"):
                native_slc.json_object('{"long":"value"}')
        with self.assertRaisesRegex(ValueError, "must be an object"):
            native_slc.json_object("[]")
        for value in [None, "not-numeric", -1, 0, float("inf")]:
            self.assertIsNone(native_slc.positive(value))
        self.assertEqual(native_slc.positive("0.5"), 0.5)
        for metadata in [
            {"properties": [], "collect": []},
            {"product_type": "SLC", "collect": {"image": []}},
        ]:
            dataset = SimpleNamespace(
                tags=lambda ns=None: (
                    {}
                    if ns
                    else {
                        "TIFFTAG_IMAGEDESCRIPTION": json.dumps(metadata),
                        "sar": "product_type=SLC",
                    }
                )
            )
            vendor, values = native_slc.tiff_metadata(dataset)
            self.assertIsInstance(values, dict)
            self.assertEqual(
                vendor, "Capella" if metadata.get("product_type") else None
            )

    def test_unknown_vendor_and_incomplete_geometry_keep_pixel_coordinates(self):
        reader = native_slc.NativeSlc()
        reader.vendor, reader.info = "Unknown", {}
        self.assertIsNone(reader.axes())
        reader.vendor = "Capella"
        self.assertIsNone(reader.axes())
        reader.info = {
            "image_geometry": {"type": "slant_plane"},
            "pixel_spacing_row": 1,
        }
        self.assertIsNone(reader.axes())
        reader.shape = (3, 4)
        metadata = native_slc.complex_metadata(reader)
        self.assertEqual(
            (metadata.ImageData.NumRows, metadata.ImageData.NumCols), (3, 4)
        )
        self.assertIs(metadata.native_slc, reader)

    def test_plain_rasters_are_not_claimed_and_slc_dimensions_must_match(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            plain = root / "plain.tif"
            with rasterio.open(
                plain, "w", driver="GTiff", width=4, height=3, count=1, dtype="uint16"
            ) as product:
                product.write(np.zeros((3, 4), dtype="uint16"), 1)
            self.assertFalse(provider.matches(root / "unused.h5"))
            self.assertFalse(provider.matches(root / "missing.tif"))
            self.assertIsNone(native_slc.open_tiff(plain, 0))
            with patch.object(
                native_slc,
                "tiff_metadata",
                side_effect=[("Capella", {"product_type": "SLC"}), (None, {})],
            ):
                with self.assertRaisesRegex(ValueError, "Not a native"):
                    native_slc.open_tiff(plain, 0)
            with self.assertRaisesRegex(ValueError, "Expected a native"):
                CapellaDetectedReader(plain, 0)
            complex_file = fixtures["write_capella"](
                root / "complex.tif", width=4, height=3
            )
            with rasterio.open(complex_file, "r+") as product:
                metadata = json.loads(product.tags()["TIFFTAG_IMAGEDESCRIPTION"])
                metadata["collect"]["image"]["rows"] = 99
                product.update_tags(TIFFTAG_IMAGEDESCRIPTION=json.dumps(metadata))
            with self.assertRaisesRegex(ValueError, "dimensions do not match"):
                native_slc.open_tiff(complex_file, 0)
            detected = fixtures["write_detected"](
                root / "detected.tif", width=4, height=3
            )
            reader = CapellaDetectedReader(detected, 0)
            try:
                with self.assertRaisesRegex(ValueError, "index zero"):
                    reader.read(slice(0, 1), slice(0, 1), index=1)
            finally:
                reader.close()


if __name__ == "__main__":
    unittest.main()
