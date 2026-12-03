import {
    clickRibbon,
    selectRibbonFor,
    createWorkspace,
    chooseFile
} from "../support/helpers";
import { test, expect, python } from "../support/fixtures";
import { existsSync, readdirSync, copyFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execute = promisify(execFile);

for (const [vendor, extension, generator, writer] of [
    ["Capella", "tif", "capella/generate-capella.py", "write_capella"]
]) {
    test(`native ${vendor} SLC preserves complex values and restores scientific controls`, async ({
        application,
        profile
    }) => {
        try {
            await execute(python, ["-c", "import h5py, numpy, rasterio"]);
        } catch {
            test.skip(
                true,
                "Native SLC integration requires the Scientific Imagery Python dependencies."
            );
        }

        const source = path.join(profile, `capella-native-slc.${extension}`);

        await execute(python, [
            "-B",
            "-c",
            "import runpy,sys; runpy.run_path(sys.argv[1])[sys.argv[2]](sys.argv[3],width=8,height=4)",
            path.resolve("examples/data", generator!),
            writer!,
            source
        ]);

        const page = await application.firstWindow();
        const workspace = await createWorkspace(application, page, profile);

        await chooseFile(application, source);
        await clickRibbon(page, "Add Image");

        const image = page.getByRole("article", {
            name: path.basename(source),
            exact: true
        });
        const preview = image.getByRole("img", {
            name: path.basename(source),
            exact: true
        });

        await expect(preview).toBeVisible();

        await clickRibbon(page, "Metadata");

        await expect(image).toContainText(`${vendor} SLC`);

        await clickRibbon(page, "Scaling");
        await page
            .getByRole("menuitemradio", { name: "Real", exact: true })
            .click();

        await expect(image).toContainText("Real component");
        expect(
            await page.evaluate(
                source =>
                    window.images!.pixel(
                        source,
                        "nova.capella-reader",
                        2,
                        3,
                        "real"
                    ),
                source
            )
        ).toMatchObject({ value: 4 });
        expect(
            (
                await page.evaluate(
                    source =>
                        window.images!.slice(
                            source,
                            "nova.capella-reader",
                            "horizontal",
                            2,
                            "imaginary"
                        ),
                    source
                )
            ).points[3]?.value
        ).toBe(4);

        for (const action of ["Crop", "Form SICD", "Create SIDD"]) {
            if (action !== "Crop") {
                await selectRibbonFor(page, "Metadata");

                await expect(
                    page.getByRole("button", { name: action, exact: true })
                ).toHaveCount(0);

                continue;
            }

            await selectRibbonFor(page, action);

            await expect(
                page.getByRole("button", { name: action, exact: true })
            ).toBeDisabled();
        }

        // Reopen from disk to verify persistence beyond the current widget state.
        await clickRibbon(page, "Close");
        await chooseFile(application, workspace);
        await clickRibbon(page, "Open");

        await expect(preview).toBeVisible();

        await clickRibbon(page, "Metadata");

        await expect(image).toContainText("Real component");

        const output = path.join(profile, "display.png");

        await application.evaluate(({ dialog }, filePath) => {
            dialog.showSaveDialog = async () => ({ canceled: false, filePath });
        }, output);
        await clickRibbon(page, "Save");

        await expect.poll(() => existsSync(output)).toBe(true);
    });
}
