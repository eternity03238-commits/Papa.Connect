import uiJson from "@content/ui/de.json";
import { UiCopy } from "./schema";

/**
 * UI microcopy (C05). Parsed at module load: an invalid delivery fails the build,
 * in the browser and on the server alike. Small enough (~12 KB) to ship to the client.
 */
export const ui: UiCopy = UiCopy.parse(uiJson);
