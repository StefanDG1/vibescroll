"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, Search, Tag } from "lucide-react";
import { postTopicName } from "@/lib/home-feed";

type Category = {
  key: string;
  name: string;
  count?: number;
  level?: string;
  parents?: string[];
};

const all = { key: "", name: "All categories" };

export function PostCategoryPicker({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: string;
  onChange: (value: string) => void;
}) {
  const activeCategory = value && !categories.some(({ key }) => key === value)
    ? [{ key: value, name: postTopicName(value) }]
    : [];
  const named: Category[] = [...categories, ...activeCategory]
    .filter(({ key, count }: Category) => key === value || count === undefined || count > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
  const names = new Map<string, number>();
  const byKey = new Map(categories.map((category) => [category.key, category.name]));
  for (const { name } of named)
    names.set(name, (names.get(name) ?? 0) + 1);
  const groups = [
    { label: "", items: [all] as Category[] },
    { label: "Collections", items: named.filter(({ level }) => level === "collection") },
    { label: "Topics", items: named.filter(({ level }) => level !== "collection") },
  ].filter(({ items }) => items.length);
  const selected = named.find(({ key }) => key === value) ?? all;
  const path = (category: Category) => category.parents?.map((key) => byKey.get(key) ?? key).join(" / ");

  return (
    <Combobox.Root
      items={groups}
      value={selected}
      isItemEqualToValue={(item, selection) => item.key === selection.key}
      itemToStringLabel={(item) => [item.name, path(item)].filter(Boolean).join(" ")}
      itemToStringValue={(item) => item.key}
      onValueChange={(item) => onChange(item?.key ?? "")}
    >
      <Combobox.Trigger
        className="choice-trigger posts-category-trigger"
        data-active={value ? "true" : undefined}
        aria-label={`Filter by category, ${selected.name}`}
      >
        <span className="choice-trigger-icon" aria-hidden="true">
          <Tag size={15} />
        </span>
        <span>{selected.name}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={7} collisionPadding={12} align="start" className="posts-category-position">
          <Combobox.Popup className="posts-category-popup">
            <div className="posts-category-search">
              <Search size={16} aria-hidden="true" />
              <Combobox.Input aria-label="Find a category" placeholder="Find a category" />
            </div>
            <Combobox.Empty>No matching categories</Combobox.Empty>
            <Combobox.List className="posts-category-list">
              {(group: (typeof groups)[number]) => (
                <Combobox.Group key={group.label} items={group.items}>
                  {group.label && <Combobox.GroupLabel>{group.label}</Combobox.GroupLabel>}
                  <Combobox.Collection>
                    {(category: Category) => (
                      <Combobox.Item key={category.key} value={category} className="posts-category-option">
                        <span>
                          {category.name}
                          {(names.get(category.name) ?? 0) > 1 && <small>{path(category)}</small>}
                        </span>
                        {category.count !== undefined && <small>{category.count}</small>}
                        <Combobox.ItemIndicator><Check size={16} aria-hidden="true" /></Combobox.ItemIndicator>
                      </Combobox.Item>
                    )}
                  </Combobox.Collection>
                </Combobox.Group>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
