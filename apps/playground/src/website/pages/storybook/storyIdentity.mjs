const explicitGroupIds = {
  BottomSheetSwitcher: 'core-bottomsheetswitcher',
  IconSizeTheming: 'core-icon-size-theming',
};

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function storyGroupId(path, title) {
  const file = path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
  return Object.hasOwn(explicitGroupIds, file) ? explicitGroupIds[file] : slug(title ?? file);
}

export function storyExportLabel(exportName) {
  // Storybook applies a start-case pass to the export name: the camel splits
  // below reproduce its word boundaries, and lone letters are uppercased.
  return exportName
    .replace(/(?<=[a-z])(?=[A-Z0-9])|(?<=[A-Z])(?=[A-Z][a-z]|[0-9])|(?<=\d)(?=[a-zA-Z])/g, ' ')
    .replace(/\b[a-z]\b/g, letter => letter.toUpperCase());
}

export function storyId(path, title, exportName) {
  return `${storyGroupId(path, title)}--${slug(storyExportLabel(exportName))}`;
}
