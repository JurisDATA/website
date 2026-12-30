import { getCollectionInfo } from "emdash";
import { backendFallback } from "./backend";

/** Public name of a collection, as set in EmDash Admin > Content Types. */
export async function getCollectionLabel(slug: string, fallback: string): Promise<string> {
	const info = await getCollectionInfo(slug).catch(
		backendFallback(`collection label ${slug}`, null),
	);
	return info?.label || fallback;
}
