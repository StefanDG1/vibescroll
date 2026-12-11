"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUpDown,
  Calendar,
  CircleDot,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ChoiceSelect } from "./choice-select";
import { PostCategoryPicker } from "./post-category-picker";
import { postTopicName } from "@/lib/home-feed";
import { uploadDateFilter } from "@/lib/post-list-filters";

export type PostsCategoryOption = {
  key: string;
  name: string;
  count?: number;
  level?: string;
  parents?: string[];
};

const statusLabels: Record<string, string> = {
  ready: "Fully analyzed",
  all: "All posts",
  not_analyzed: "Without analysis",
  in_progress: "In progress",
  failed: "Needs attention",
};

const uploadedLabels: Record<string, string> = {
  "7": "Past 7 days",
  "30": "Past 30 days",
  "365": "Past year",
};

const sortLabels: Record<string, string> = {
  newest: "Recently added",
  oldest: "Oldest added",
  published: "Recently uploaded",
};

function isEditableElement(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function PostsToolbar({
  search,
  onSearchChange,
  categories,
  category,
  onCategoryChange,
  filter,
  defaultFilter,
  onFilterChange,
  uploaded,
  onUploadedChange,
  sort,
  onSortChange,
  onClearAll,
  loading = false,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  categories: PostsCategoryOption[];
  category: string;
  onCategoryChange: (value: string) => void;
  filter: string;
  defaultFilter: string;
  onFilterChange: (value: string) => void;
  uploaded: string;
  onUploadedChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
  onClearAll: () => void;
  loading?: boolean;
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const filtersPanelId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditableElement(event.target)
      )
        return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const effectiveFilter = filter || "all";
  const statusActive = Boolean(filter && filter !== defaultFilter);
  const categoryActive = Boolean(category);
  const uploadedActive = Boolean(uploaded);
  const normalizedSort = ["oldest", "published"].includes(sort)
    ? sort
    : "newest";
  const sortActive = !search.trim() && normalizedSort !== "newest";

  const activeCategoryName = category
    ? (categories.find((item) => item.key === category)?.name ??
      postTopicName(category))
    : "";

  const activeChips: {
    key: string;
    label: string;
    removeLabel: string;
    onRemove: () => void;
  }[] = [];

  if (categoryActive) {
    activeChips.push({
      key: "category",
      label: activeCategoryName,
      removeLabel: `Remove category filter ${activeCategoryName}`,
      onRemove: () => onCategoryChange(""),
    });
  }
  if (statusActive) {
    const label = statusLabels[effectiveFilter] ?? effectiveFilter;
    activeChips.push({
      key: "status",
      label,
      removeLabel: `Reset status filter from ${label}`,
      onRemove: () => onFilterChange(defaultFilter),
    });
  }
  if (uploadedActive) {
    const label = uploadedLabels[uploaded] ?? uploaded;
    activeChips.push({
      key: "uploaded",
      label: `Uploaded: ${label}`,
      removeLabel: `Remove upload date filter ${label}`,
      onRemove: () => onUploadedChange(""),
    });
  }
  if (sortActive) {
    const label = sortLabels[normalizedSort] ?? normalizedSort;
    activeChips.push({
      key: "sort",
      label: `Sort: ${label}`,
      removeLabel: `Reset sort from ${label}`,
      onRemove: () => onSortChange("newest"),
    });
  }

  const activeFilterCount = activeChips.length;
  const hasAnyActiveControl = Boolean(search.trim()) || activeFilterCount > 0;

  return (
    <search className="posts-toolbar" aria-label="Search and filter posts">
      <div className="posts-search-row">
        <div className="posts-search-field">
          {loading ? (
            <Loader2 size={17} className="spinner" aria-hidden="true" />
          ) : (
            <Search size={17} aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            aria-label="Search posts"
            type="search"
            value={search}
            placeholder="Search posts or creators"
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              if (search) {
                event.preventDefault();
                onSearchChange("");
              } else {
                event.currentTarget.blur();
              }
            }}
          />
          {search ? (
            <button
              type="button"
              aria-label="Clear search"
              className="asset-icon-button posts-search-clear"
              onClick={() => {
                onSearchChange("");
                inputRef.current?.focus();
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : (
            <kbd className="posts-search-shortcut" aria-hidden="true">
              /
            </kbd>
          )}
        </div>
        <button
          type="button"
          className="posts-filters-toggle"
          aria-expanded={mobileFiltersOpen}
          aria-controls={filtersPanelId}
          data-active={
            mobileFiltersOpen || activeFilterCount > 0 ? "true" : undefined
          }
          onClick={() => setMobileFiltersOpen((open) => !open)}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span
              className="posts-filters-badge"
              aria-label={`${activeFilterCount} active`}
            >
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <div
        id={filtersPanelId}
        className="posts-filters-row"
        data-open={mobileFiltersOpen ? "true" : undefined}
      >
        <div className="posts-filters-group">
          <PostCategoryPicker
            categories={categories}
            value={category}
            onChange={onCategoryChange}
          />
          <ChoiceSelect
            modal={false}
            aria-label="Analysis status"
            icon={<CircleDot size={15} />}
            active={statusActive}
            value={effectiveFilter}
            onValueChange={onFilterChange}
          >
            <option value="ready">Fully analyzed</option>
            <option value="all">All posts</option>
            <option value="not_analyzed">Without analysis</option>
            <option value="in_progress">In progress</option>
            <option value="failed">Needs attention</option>
          </ChoiceSelect>
          <ChoiceSelect
            modal={false}
            aria-label="Original upload date"
            icon={<Calendar size={15} />}
            active={uploadedActive}
            value={uploaded || "any"}
            onValueChange={(value) => onUploadedChange(uploadDateFilter(value))}
          >
            <option value="any">Any upload date</option>
            <option value="7">Past 7 days</option>
            <option value="30">Past 30 days</option>
            <option value="365">Past year</option>
          </ChoiceSelect>
        </div>

        <div className="posts-sort-group">
          {search.trim() ? (
            <span className="posts-sort-relevance">
              <ArrowUpDown size={14} aria-hidden="true" />
              Relevance
            </span>
          ) : (
            <ChoiceSelect
              modal={false}
              aria-label="Sort posts"
              icon={<ArrowUpDown size={15} />}
              active={sortActive}
              value={normalizedSort}
              onValueChange={onSortChange}
            >
              <option value="newest">Recently added</option>
              <option value="oldest">Oldest added</option>
              <option value="published">Recently uploaded</option>
            </ChoiceSelect>
          )}
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="posts-active-chips">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className="posts-filter-chip"
              aria-label={chip.removeLabel}
              onClick={chip.onRemove}
            >
              <span>{chip.label}</span>
              <X size={13} aria-hidden="true" />
            </button>
          ))}
          {hasAnyActiveControl && (
            <button
              type="button"
              className="posts-clear-filters"
              onClick={onClearAll}
            >
              Clear all
            </button>
          )}
        </div>
      )}
    </search>
  );
}
