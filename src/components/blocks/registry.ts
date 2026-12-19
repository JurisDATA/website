import { defineBlockComponents, type BlockComponent, type BlockValue } from "emdash/ui";
import type { ImageValue, PortableTextBlock } from "emdash";
import Hero from "./Hero.astro";
import RichText from "./RichText.astro";
import Cta from "./Cta.astro";
import MetricGrid from "./MetricGrid.astro";
import TerminalPanel from "./TerminalPanel.astro";
import Chart from "./Chart.astro";
import MissingBlock from "./MissingBlock.astro";

export interface HeroBlock extends BlockValue {
	_type: "hero";
	eyebrow?: string;
	heading?: string;
	body?: PortableTextBlock[];
	image?: ImageValue | null;
	primary_label?: string;
	primary_url?: string;
	secondary_label?: string;
	secondary_url?: string;
}

export interface RichTextBlock extends BlockValue {
	_type: "rich_text";
	heading?: string;
	body?: PortableTextBlock[];
}

export interface CtaBlock extends BlockValue {
	_type: "cta";
	heading?: string;
	body?: PortableTextBlock[];
	link_label?: string;
	link_url?: string;
}

export interface MetricGridBlock extends BlockValue {
	_type: "metric_grid";
	heading?: string;
	items?: Array<{ label: string; value: string; note?: string }>;
}

export interface TerminalPanelBlock extends BlockValue {
	_type: "terminal_panel";
	title?: string;
	content?: PortableTextBlock[];
}

export interface ChartBlock extends BlockValue {
	_type: "chart";
	title?: string;
	description?: string;
	chart_type?: "heatmap" | "radar" | "bar";
	items?: Array<{ label: string; value: number }>;
}

export type LayoutBlock =
	| HeroBlock
	| RichTextBlock
	| CtaBlock
	| MetricGridBlock
	| TerminalPanelBlock
	| ChartBlock;

export const layoutBlockComponents = defineBlockComponents<LayoutBlock>({
	hero: Hero as unknown as BlockComponent<HeroBlock>,
	rich_text: RichText as unknown as BlockComponent<RichTextBlock>,
	cta: Cta as unknown as BlockComponent<CtaBlock>,
	metric_grid: MetricGrid as unknown as BlockComponent<MetricGridBlock>,
	terminal_panel: TerminalPanel as unknown as BlockComponent<TerminalPanelBlock>,
	chart: Chart as unknown as BlockComponent<ChartBlock>,
});

export const layoutBlockFallback = MissingBlock as unknown as BlockComponent<LayoutBlock>;
