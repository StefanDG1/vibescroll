"use client";

import { useState, type ReactNode } from "react";
import { Button, Tree, TreeItem, TreeItemContent, type Key } from "react-aria-components";
import { ChevronRight, FileText, Folder } from "lucide-react";
import { buildTopicTree, topicPath, type TopicNode } from "@/lib/topic-tree";
import { titleCase } from "@/lib/title-case";
import styles from "./library-atlas.module.css";

type Topic = {
  id: string;
  name: string;
  parentId?: string;
  ideas: number;
  posts: number;
  aliases?: string[];
  autoCategory?: boolean;
};

function buildFilingTree(topics: Topic[], filing: "Personal" | "Business") {
  const records = new Map(topics.map((topic) => [topic.id, topic]));
  const roots = buildTopicTree(topics);
  const filingRoots = roots.filter((root) => {
    const topic = records.get(root.id);
    return topic?.autoCategory && ["Personal", "Business"].includes(topic.name);
  });
  const filingRoot = filingRoots.find((root) => records.get(root.id)?.name === filing);
  return {
    records,
    roots: filingRoots.length
      ? [...(filingRoot ? [filingRoot] : []), ...roots.filter((root) => !filingRoots.includes(root))]
      : roots,
  };
}

function topicContext(topic: Topic, siblings: Topic[], topics: Topic[]) {
  const duplicates = siblings.filter(({ name }) => name.toLocaleLowerCase() === topic.name.toLocaleLowerCase());
  if (duplicates.length < 2) return undefined;
  const alias = topic.aliases?.find((name) =>
    duplicates.every((other) => other.id === topic.id || !other.aliases?.includes(name)),
  );
  const path = topicPath(topics, topic.id).slice(0, -1).map(({ name }) => titleCase(name)).join(" / ");
  const order = duplicates.findIndex(({ id }) => id === topic.id) + 1;
  return alias || [path, `${order} of ${duplicates.length}`].filter(Boolean).join(" · ");
}

export function TopicDiagram({
  topics,
  onOpen,
  selectedId,
  representation = "tree",
  filing = "Business",
  children,
}: {
  topics: Topic[];
  onOpen: (topic: Topic) => void;
  selectedId?: string;
  representation?: "tree" | "folders";
  filing?: "Personal" | "Business";
  children?: ReactNode;
}) {
  const { records, roots } = buildFilingTree(topics, filing);
  const [disclosure, setDisclosure] = useState<{ selectedId: string | undefined; keys: Set<Key> }>();
  const [folder, setFolder] = useState<string>();
  const visible = new Set<string>();
  function markVisible(node: TopicNode) {
    visible.add(node.id);
    node.children.forEach(markVisible);
  }
  roots.forEach(markVisible);
  const selected = selectedId && visible.has(selectedId) ? records.get(selectedId) : undefined;
  const ancestry = selected ? topicPath(topics, selected.id).slice(0, -1).map(({ id }) => id) : [];
  const defaultExpanded = new Set<Key>([
    ...roots.filter((node) => records.get(node.id)?.autoCategory).map(({ id }) => id),
    ...ancestry,
  ]);
  const expandedKeys = disclosure?.selectedId === selected?.id
    ? disclosure?.keys ?? defaultExpanded
    : new Set([...(disclosure?.keys ?? defaultExpanded), ...ancestry]);

  function select(topic: Topic) {
    setDisclosure({ selectedId: topic.id, keys: new Set([...expandedKeys, ...topicPath(topics, topic.id).slice(0, -1).map(({ id }) => id)]) });
    onOpen(topic);
  }

  function rows(nodes: TopicNode[], depth = 0): ReactNode {
    const siblings = nodes.map(({ id }) => records.get(id)!);
    return nodes.map((node) => {
      const topic = records.get(node.id)!;
      const name = titleCase(topic.name);
      const context = topicContext(topic, siblings, topics);
      return (
        <TreeItem
          key={node.id}
          id={node.id}
          textValue={name}
          className={styles.treeItem}
          style={{ paddingInlineStart: `${8 + Math.min(depth, 7) * 13}px` }}
        >
          <TreeItemContent>
            {({ isExpanded, hasChildItems }) => (
              <>
                {hasChildItems ? (
                  <Button slot="chevron" className={styles.chevron} aria-label={`${isExpanded ? "Collapse" : "Expand"} ${name}`}>
                    <ChevronRight size={16} aria-hidden="true" />
                  </Button>
                ) : <span className={styles.chevronSpace} />}
                <span className={styles.topicLabel}>
                  <span>{name}</span>
                  {context && <small>{context}</small>}
                </span>
                {topic.ideas > 0 && <span className={styles.count} aria-label={`${topic.ideas} insights on this page`}>{topic.ideas}</span>}
              </>
            )}
          </TreeItemContent>
          {rows(node.children, depth + 1)}
        </TreeItem>
      );
    });
  }

  function find(nodes: TopicNode[], id: string): TopicNode | undefined {
    for (const node of nodes) {
      if (node.id === id) return node;
      const match = find(node.children, id);
      if (match) return match;
    }
  }

  if (!roots.length) return null;

  if (representation === "folders") {
    const activeFolder = folder !== undefined
      ? find(roots, folder)
      : selected?.parentId ? find(roots, selected.parentId) : undefined;
    const entries = activeFolder?.children ?? roots;
    const siblings = entries.map(({ id }) => records.get(id)!);
    const crumbs = activeFolder ? topicPath(topics, activeFolder.id).filter(({ id }) => visible.has(id)) : [];
    return (
      <>
        <nav className={styles.crumbs} aria-label="Folder path">
          <button type="button" onClick={() => setFolder("")}>Topics</button>
          {crumbs.map(({ id, name }, index) => (
            <span key={id}>
              <ChevronRight size={13} aria-hidden="true" />
              {index === crumbs.length - 1 ? <span aria-current="location">{titleCase(name)}</span> : <button type="button" onClick={() => setFolder(id)}>{titleCase(name)}</button>}
            </span>
          ))}
        </nav>
        <ul className={styles.folderList} aria-label="Topic folders">
          {entries.map((node) => {
            const topic = records.get(node.id)!;
            const container = node.children.length > 0;
            const context = topicContext(topic, siblings, topics);
            const Icon = container ? Folder : FileText;
            return (
              <li key={node.id}>
                <button type="button" aria-current={selected?.id === node.id ? "true" : undefined} onClick={() => {
                  if (container) setFolder(node.id);
                  select(topic);
                }}>
                  <Icon size={16} aria-hidden="true" />
                  <span className={styles.topicLabel}><span>{titleCase(topic.name)}</span>{context && <small>{context}</small>}</span>
                  {container ? <ChevronRight size={15} aria-hidden="true" /> : topic.ideas > 0 && <span className={styles.count} aria-label={`${topic.ideas} insights on this page`}>{topic.ideas}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {children}
      </>
    );
  }

  return (
    <>
      <Tree
        aria-label="Topics"
        className={styles.tree}
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={selected ? [selected.id] : []}
        expandedKeys={expandedKeys}
        onExpandedChange={(keys) => setDisclosure({ selectedId: selected?.id, keys })}
        onSelectionChange={(keys) => {
          if (keys === "all") return;
          const id = keys.values().next().value;
          const topic = typeof id === "string" ? records.get(id) : undefined;
          if (topic) select(topic);
        }}
      >
        {rows(roots)}
      </Tree>
      {children}
    </>
  );
}
