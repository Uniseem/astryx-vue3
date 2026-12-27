/**
 * Data shapes of autodocsData.generated.json (see buildAutodocsData.mjs).
 * The mirror renders these verbatim; every html field is upstream-captured
 * markup sanitized only for scripts and scope-leaking inline styles.
 */

export interface AutodocsStory {
  anchorDomId: string | null;
  storyId: string | null;
  h3Id?: string | null;
  title?: string | null;
  descriptionHtml?: string | null;
  renderText: string;
  source: string | null;
  sourceHtml?: string | null;
  /** Upstream docs.story.inline (default true). False renders in an iframe. */
  inline?: boolean;
  /** Upstream docs.story.height/iframeHeight for iframe stories. */
  storyHeight?: string | null;
  /** Upstream layout parameter: padded | fullscreen | centered. */
  layout?: string;
}

export interface AutodocsArgsRow {
  nameText: string;
  descText: string;
  defText: string;
  controlText: string;
  nameHtml: string;
  descriptionHtml: string;
  defaultHtml: string;
  controlHtml: string;
}

export interface AutodocsEntry {
  componentKey: string;
  title: string | null;
  descriptionHtml: string | null;
  argsRows: AutodocsArgsRow[];
  primary: AutodocsStory | null;
  stories: AutodocsStory[];
}

export interface AutodocsData {
  commit: string;
  generated: string;
  entries: Record<string, AutodocsEntry>;
}
