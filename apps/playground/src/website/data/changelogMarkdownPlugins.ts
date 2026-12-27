// Ported from upstream docsite (meta/astryx main):
//   components/changelogComponentLinks.ts, components/changelogPullRequestLinks.ts,
//   components/componentCodeSpan.ts, lib/changelogCutoffs.ts,
//   plus componentLinkTargets/linkifyContributors/addEmptyReleasePlaceholders
//   from components/changelogLinkify.ts — © Meta Platforms, Inc. and affiliates (MIT).
//
// The changelog links component names and pull requests with AST-level Markdown
// plugins, exactly as upstream's ChangelogView does. The older text-level
// regex linkifier (changelogLinks.ts) corrupted code spans by injecting link
// syntax inside backticks; these plugins instead wrap the parsed inlineCode
// node in a link node, which renders as linked code.
import {
  createMarkdownPlugin,
  createMarkdownTextTransform,
} from '@syntrofic/core/Markdown/plugins';
import {allComponentEntries} from './componentLibrary';

export const GITHUB_REPO = 'https://github.com/meta/astryx';
const GITHUB_HOST = new URL(GITHUB_REPO).origin;

/** The version heading that starts each release in a package's changelog. */
export const RELEASE_HEADING = /^#\s+\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** Add a visible note to release sections that contain only a version heading. */
export function addEmptyReleasePlaceholders(markdown: string): string {
  return markdown
    .split(/\n+---\n+/)
    .map(section => {
      const trimmed = section.trim();
      return RELEASE_HEADING.test(trimmed)
        ? `${trimmed}\n\n_No changes in this release._`
        : trimmed;
    })
    .join('\n\n---\n\n');
}

/** Link the standalone `- @handle` contributor bullets to GitHub profiles. */
export function linkifyContributors(markdown: string): string {
  return markdown.replace(
    /^(\s*-\s+)@([A-Za-z\d](?:[A-Za-z\d-]{0,37}[A-Za-z\d])?)[ \t]*$/gm,
    `$1[@$2](${GITHUB_HOST}/$2)`,
  );
}

// ---------------------------------------------------------------------------
// componentCodeSpan.ts
// ---------------------------------------------------------------------------

/**
 * The component or hook name an inline code span refers to, or null: one
 * documented name, that name with an `XDS` prefix, or one JSX tag of it.
 */
export function componentCodeSpanName(
  code: string,
  isDocumented: (name: string) => boolean,
): string | null {
  const text = code.trim();
  const jsx = /^<([A-Z][A-Za-z\d]*)\s*\/?>$/.exec(text);
  const name = jsx != null ? jsx[1] : text;
  if (isDocumented(name)) {
    return name;
  }
  if (name.startsWith('XDS') && isDocumented(name.slice(3))) {
    return name.slice(3);
  }
  return null;
}

// ---------------------------------------------------------------------------
// changelogCutoffs.ts
// ---------------------------------------------------------------------------

/**
 * The newest release of each package whose notes link bare component names.
 * Release notes were written for that rule up to here, and they stay as they
 * were released. A package that is not listed links only marked names.
 */
export const CHANGELOG_BARE_NAME_CUTOFFS: Readonly<Record<string, string>> = {
  '@astryxdesign/core': '0.7.23',
  '@astryxdesign/cli': '0.7.23',
  '@astryxdesign/richtext': '0.7.23',
  '@astryxdesign/lab': '0.1.9',
  '@astryxdesign/charts': '0.1.9',
};

interface Version {
  readonly release: readonly [number, number, number];
  readonly prerelease: readonly string[];
}

function parseVersion(text: string): Version | null {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(text);
  if (match == null) {
    return null;
  }
  return {
    release: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] == null ? [] : match[4].split('.'),
  };
}

/** Semantic-version precedence: a prerelease comes before its release. */
export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (left == null || right == null) {
    throw new Error(`Not a release version: ${left == null ? a : b}`);
  }
  for (let index = 0; index < 3; index++) {
    const delta = left.release[index] - right.release[index];
    if (delta !== 0) {
      return delta;
    }
  }
  if (left.prerelease.length === 0 || right.prerelease.length === 0) {
    return right.prerelease.length - left.prerelease.length;
  }
  const length = Math.max(left.prerelease.length, right.prerelease.length);
  for (let index = 0; index < length; index++) {
    const x = left.prerelease[index];
    const y = right.prerelease[index];
    if (x === undefined || y === undefined) {
      return x === undefined ? -1 : 1;
    }
    const xNumeric = /^\d+$/.test(x);
    const yNumeric = /^\d+$/.test(y);
    if (xNumeric && yNumeric) {
      const delta = Number(x) - Number(y);
      if (delta !== 0) {
        return delta;
      }
    } else if (xNumeric !== yNumeric) {
      return xNumeric ? -1 : 1;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return 0;
}

/**
 * The version a release heading's text names, such as `0.7.23` or
 * `0.7.24-rc.1`, or null when the text is not a release heading. A heading
 * with build metadata (`0.7.24+build.1`) is not one.
 */
export function releaseHeadingVersion(text: string): string | null {
  const version = text.trim();
  return RELEASE_HEADING.test(`# ${version}`) ? version : null;
}

/**
 * Whether a release section links bare words that spell a component name. A
 * section links them only when its version is at or below its package's
 * cutoff. Content before the first release heading (no version) and every
 * section of a package with no cutoff link only marked names.
 */
export function linksBareComponentNames(
  cutoff: string | null,
  version: string | null,
): boolean {
  return (
    cutoff != null && version != null && compareVersions(version, cutoff) <= 0
  );
}

// ---------------------------------------------------------------------------
// changelogLinkify.ts: componentLinkTargets
// ---------------------------------------------------------------------------

// Upstream takes the full registry — every documented component and hook of
// every package, canary or not (verified: the upstream registry and the
// replication's are the same 396 entries).
export const changelogComponentNames: readonly string[] = allComponentEntries
  .map(({name}) => name);

function componentLinkTargets(names: readonly string[]): {
  hrefs: ReadonlyMap<string, string>;
  alternation: string;
} {
  const hrefs = new Map<string, string>();
  for (const name of names) {
    hrefs.set(name, `/components/${name}`);
    hrefs.set('XDS' + name, `/components/${name}`);
  }
  const alternation = [...hrefs.keys()]
    .sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return {hrefs, alternation};
}

// ---------------------------------------------------------------------------
// changelogComponentLinks.ts
// ---------------------------------------------------------------------------

interface Node {
  readonly type: string;
  readonly value?: string;
  readonly url?: string;
  readonly depth?: number;
  readonly children?: readonly Node[];
  readonly position?: {
    readonly start: {readonly offset?: number};
    readonly end: {readonly offset?: number};
  };
}

/** Nodes whose text stays as written in a section that links marked names. */
const KEEP_AS_WRITTEN = new Set(['heading', 'link', 'code', 'extension']);

/**
 * The version of a release heading, or null for any other block. The heading
 * must be a literal `# X.Y.Z` line in the source, as the page split reads it:
 * an escaped, encoded or indented heading that renders the same text is not
 * a release heading.
 */
function headingVersion(block: Node, source: string): string | null {
  if (block.type !== 'heading' || block.depth !== 1) {
    return null;
  }
  const start = block.position?.start.offset;
  const end = block.position?.end.offset;
  if (start == null || end == null) {
    return null;
  }
  const line = source.slice(start, end).trimEnd();
  return RELEASE_HEADING.test(line)
    ? releaseHeadingVersion(line.replace(/^#\s+/, ''))
    : null;
}

export function createChangelogComponentLinks(
  names: readonly string[],
  cutoff: string | null,
) {
  if (names.length === 0) {
    return null;
  }
  const {hrefs, alternation} = componentLinkTargets(names);
  const documented = new Set(names);
  const isDocumented = (name: string) => documented.has(name);

  const linkBareNames = createMarkdownTextTransform({
    pattern: new RegExp(`\\b(?:${alternation})\\b`, 'g'),
    replace: match => ({
      type: 'link',
      url: hrefs.get(match[0]) ?? '',
      children: [{type: 'text', value: match[0]}],
    }),
  });

  const linkCodeSpans = (node: Node): Node => {
    if (node.type === 'inlineCode') {
      const name = componentCodeSpanName(node.value ?? '', isDocumented);
      return name == null
        ? node
        : {type: 'link', url: `/components/${name}`, children: [node]};
    }
    if (node.children == null || KEEP_AS_WRITTEN.has(node.type)) {
      return node;
    }
    let changed = false;
    const children = node.children.map(child => {
      const next = linkCodeSpans(child);
      changed ||= next !== child;
      return next;
    });
    return changed ? {...node, children} : node;
  };

  const linkSection = (
    blocks: Node[],
    version: string | null,
    context: {source: string},
  ): readonly Node[] => {
    if (linksBareComponentNames(cutoff, version)) {
      return linkBareNames({type: 'root', children: blocks} as never, context as never).children as Node[];
    }
    return blocks.map(block => linkCodeSpans(block) as Node);
  };

  return createMarkdownPlugin({
    name: 'docsite-changelog-component-links',
    apiVersion: 1,
    transform: (document: Node & {children: Node[]}, context: {source: string}) => {
      const children: Node[] = [];
      let section: Node[] = [];
      let version: string | null = null;
      for (const block of document.children) {
        const next = headingVersion(block, context.source);
        if (next != null) {
          children.push(...linkSection(section, version, context));
          section = [];
          version = next;
        }
        section.push(block);
      }
      children.push(...linkSection(section, version, context));
      return {...document, children};
    },
  });
}

// ---------------------------------------------------------------------------
// changelogPullRequestLinks.ts
// ---------------------------------------------------------------------------

export const changelogPullRequestLinks = createMarkdownPlugin({
  name: 'docsite-changelog-pull-request-links',
  apiVersion: 1,
  transform: createMarkdownTextTransform({
    pattern: /(?<!\[)#(\d+)/g,
    requiredSubstrings: ['#'],
    replace: match => ({
      type: 'link',
      url: `${GITHUB_REPO}/pull/${match[1]}`,
      children: [{type: 'text', value: match[0]}],
    }),
  }),
});
