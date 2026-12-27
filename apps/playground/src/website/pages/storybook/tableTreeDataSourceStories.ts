// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Table, useTableTreeData, type TableColumn} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {useTableTreeDataSource} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

interface FileRow extends Record<string, unknown> {
  id: string;
  name: string;
  kind: string;
  isFolder: boolean;
}

function folder(id: string, name: string): FileRow {
  return {id, name, kind: 'Folder', isFolder: true};
}

function file(id: string, name: string): FileRow {
  return {id, name, kind: 'File', isFolder: false};
}

const roots: FileRow[] = [
  folder('documents', 'Documents'),
  folder('photos', 'Photos'),
  folder('empty', 'Empty folder'),
  folder('broken', 'Folder that fails once'),
  file('readme', 'README.txt'),
];

const children: Record<string, FileRow[]> = {
  documents: [folder('reports', 'Reports'), file('notes', 'notes.txt')],
  reports: [file('q1', 'q1.pdf'), file('q2', 'q2.pdf')],
  photos: [file('beach', 'beach.jpg'), file('forest', 'forest.jpg')],
  empty: [],
  broken: [file('recovered', 'recovered.txt')],
};

const columns: TableColumn<FileRow>[] = [
  {key: 'name', header: 'Name'},
  {key: 'kind', header: 'Kind'},
];

const isFolder = (row: FileRow) => row.isFolder;
const getFileLabel = (row: FileRow) => row.name;

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, {once: true});
  });
}

const TreeDataStory = defineComponent({
  name: 'TreeDataStory',
  setup() {
    const requests = ref(0);
    let hasFailed = false;
    const loadChildren = async (row: FileRow, {signal}: {signal: AbortSignal}) => {
      requests.value += 1;
      await wait(700, signal);
      if (row.id === 'broken' && !hasFailed) {
        hasFailed = true;
        throw new Error('The request failed');
      }
      return children[row.id] ?? [];
    };
    const files = useTableTreeDataSource<FileRow>({
      data: roots,
      idKey: 'id',
      isItemExpandable: isFolder,
      loadChildren,
      treeColumnKey: 'name',
      loadingLabel: 'Loading files',
      errorLabel: 'Files did not load',
      retryLabel: 'Try again',
    });
    const tree = useTableTreeData<FileRow>({
      ...files.treeConfig,
      getRowLabel: getFileLabel,
    });
    return () => h(VStack, {gap: 3, width: 560}, {default: () => [
      h(Table, {
        data: files.visibleData,
        columns,
        idKey: 'id',
        plugins: {tree, treeStatus: files.plugin},
      }),
      h(Text, {type: 'supporting'}, {default: () => `Requests so far: ${requests.value}`}),
    ]});
  },
});

const stories: readonly Fixture[] = [
  {name: 'Default', view: () => h(TreeDataStory)},
];

export default stories;
