import { test } from "node:test";
import assert from "node:assert/strict";
import plugin from "../../dist/index.js";

test("Capella reader uses injected services and preserves native source operations", async () => {
    const requests = [];
    const progress = [];
    let identity = "capella";
    plugin.initialize({
        directory: "/plugins/capella",
        scientific: { backendDirectory: "/nova/scientific/backend" },
        python: {
            async run(script, args, options) {
                requests.push({ script, args, options });
                options.onStderr?.("NOVA_LOAD_PRO");
                options.onStderr?.("GRESS:42\n");
                return {
                    stdout: args.includes("--identify")
                        ? JSON.stringify(identity)
                        : '{"width":8,"height":4,"productType":"capella","supportsCrop":false}',
                    stderr: ""
                };
            }
        }
    });
    assert.equal(await plugin.canOpen("/source.tif", {}), true);
    identity = "raster";
    assert.equal(await plugin.canOpen("/other.tif", {}), false);
    const image = await plugin.open(
        "/source.tif",
        {},
        undefined,
        undefined,
        value => progress.push(value)
    );
    assert.equal(image.sourceSelectorLabel, undefined);
    assert.equal(image.supportsCrop, false);
    assert.notEqual(image.supportsNativeSave, false);
    assert.equal(image.productType, "capella");
    assert.deepEqual(progress, [42]);
    assert.ok(
        requests.every(
            request =>
                request.script === "backend/runtime.py" &&
                request.args[0] === "/nova/scientific/backend"
        )
    );
    assert.ok(
        requests.every(
            request => request.options.requirements === "requirements.txt"
        )
    );
    await plugin.readPixel(
        "/source.tif",
        1,
        2,
        { managedDependencies: false, maxTiffPixels: 0 },
        "power"
    );
    assert.equal(requests.at(-1).options.requirements, undefined);
    assert.deepEqual(requests.at(-1).args.slice(-2), [
        "--max-tiff-pixels",
        "0"
    ]);
    const controller = new AbortController();
    await plugin.exportNumerical(
        "/source.tif",
        "/samples.npz",
        { format: "npz", signal: controller.signal },
        {}
    );
    assert.equal(requests.at(-1).options.signal, controller.signal);
});
