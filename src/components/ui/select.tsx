"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search, X } from "lucide-react";

interface OptionItem {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export interface ModernSelectProps {
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  containerClassName?: string;
  disabled?: boolean;
  required?: boolean;
  children?: React.ReactNode;
  placeholder?: string;
  searchable?: boolean | "auto";
  searchPlaceholder?: string;
  title?: string;
  "aria-label"?: string;
}

function getNodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join("");
  if (React.isValidElement(node)) {
    return getNodeText((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

function extractOptions(children: React.ReactNode, groupName?: string): OptionItem[] {
  const items: OptionItem[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === "optgroup") {
      const props = child.props as { label?: string; children?: React.ReactNode };
      items.push(...extractOptions(props.children, props.label));
    } else if (child.type === "option") {
      const props = child.props as {
        value?: string | number;
        disabled?: boolean;
        children?: React.ReactNode;
      };
      const val = props.value !== undefined ? String(props.value) : "";
      const lbl = getNodeText(props.children).trim();
      items.push({ value: val, label: lbl, group: groupName, disabled: Boolean(props.disabled) });
    } else if ((child.props as { children?: React.ReactNode })?.children) {
      items.push(...extractOptions((child.props as { children?: React.ReactNode }).children, groupName));
    }
  });
  return items;
}

export const ModernSelect: React.FC<ModernSelectProps> = ({
  value,
  onChange,
  className = "",
  containerClassName,
  disabled = false,
  required = false,
  children,
  placeholder = "Select...",
  searchable = "auto",
  searchPlaceholder = "Search options...",
  title,
  "aria-label": ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const [coords, setCoords] = useState<{
    top: number;
    bottom: number;
    left: number;
    width: number;
    maxListHeight: number;
    openUp: boolean;
  }>({
    top: 0,
    bottom: 0,
    left: 12,
    width: 240,
    maxListHeight: 240,
    openUp: false,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const options = useMemo(() => extractOptions(children), [children]);
  const currentVal = value !== undefined && value !== null ? String(value) : "";
  const selectedOption = options.find((o) => o.value === currentVal);

  const showSearch = useMemo(() => {
    if (searchable === true) return true;
    if (searchable === false) return false;
    return options.length >= 6;
  }, [searchable, options.length]);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.group && o.group.toLowerCase().includes(q)) ||
        o.value.toLowerCase().includes(q)
    );
  }, [options, searchQuery]);

  const updatePosition = useCallback(() => {
    if (!buttonRef.current || typeof window === "undefined") return;
    const vw = window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    const mobile = vw < 640;
    setIsMobileSheet(mobile);
    if (mobile) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const minMenuWidth = showSearch ? Math.max(rect.width, 240) : Math.max(rect.width, 190);
    const width = Math.min(minMenuWidth, vw - 24);
    const searchChrome = showSearch ? 52 : 8;
    const spaceBelow = Math.max(0, vh - rect.bottom - 14);
    const spaceAbove = Math.max(0, rect.top - 14);
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availableSpace = openUp ? spaceAbove : spaceBelow;
    const maxListHeight = Math.max(130, Math.min(256, availableSpace - searchChrome));
    const clampedLeft = Math.max(12, Math.min(rect.left, vw - width - 12));

    setCoords({
      top: rect.bottom + 6,
      bottom: vh - rect.top + 6,
      left: clampedLeft,
      width,
      maxListHeight,
      openUp,
    });
  }, [showSearch]);

  useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setHighlightedIdx(-1);
      return;
    }
    updatePosition();

    const initIdx = filteredOptions.findIndex((o) => o.value === currentVal && !o.disabled);
    setHighlightedIdx(initIdx >= 0 ? initIdx : filteredOptions.findIndex((o) => !o.disabled));

    // Only auto-focus search on non-touch desktop pointers so mobile screens don't pop up keyboard over options
    const isCoarsePointer =
      typeof window !== "undefined" &&
      (window.innerWidth < 640 || window.matchMedia?.("(pointer: coarse)").matches);

    const focusTimer = window.setTimeout(() => {
      if (showSearch && !isCoarsePointer && searchInputRef.current) {
        searchInputRef.current.focus({ preventScroll: true });
      }
    }, 10);

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const handleScrollOrResize = (e?: Event) => {
      if (e && e.target instanceof Node && menuRef.current?.contains(e.target)) return;
      updatePosition();
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    window.visualViewport?.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      window.visualViewport?.removeEventListener("resize", handleScrollOrResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, updatePosition, showSearch]);

  useEffect(() => {
    if (!open || isMobileSheet) return;
    if (highlightedIdx >= 0 && optionRefs.current[highlightedIdx]) {
      optionRefs.current[highlightedIdx]?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIdx, open, isMobileSheet]);

  const handleSelect = useCallback(
    (val: string) => {
      setOpen(false);
      if (onChange) {
        const syntheticEvent = {
          target: { value: val },
          currentTarget: { value: val },
        } as React.ChangeEvent<HTMLSelectElement>;
        onChange(syntheticEvent);
      }
      window.requestAnimationFrame(() => {
        buttonRef.current?.focus({ preventScroll: true });
      });
    },
    [onChange]
  );

  const moveHighlight = useCallback(
    (direction: 1 | -1 | "first" | "last") => {
      const enabledIndices = filteredOptions
        .map((o, idx) => (o.disabled ? -1 : idx))
        .filter((idx) => idx >= 0);
      if (enabledIndices.length === 0) return;

      if (direction === "first") {
        setHighlightedIdx(enabledIndices[0]);
        return;
      }
      if (direction === "last") {
        setHighlightedIdx(enabledIndices[enabledIndices.length - 1]);
        return;
      }
      const pos = enabledIndices.indexOf(highlightedIdx);
      if (pos === -1) {
        setHighlightedIdx(direction === 1 ? enabledIndices[0] : enabledIndices[enabledIndices.length - 1]);
      } else {
        const nextPos = (pos + direction + enabledIndices.length) % enabledIndices.length;
        setHighlightedIdx(enabledIndices[nextPos]);
      }
    },
    [filteredOptions, highlightedIdx]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        updatePosition();
        setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      buttonRef.current?.focus({ preventScroll: true });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      moveHighlight(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveHighlight(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      moveHighlight("first");
    } else if (e.key === "End") {
      e.preventDefault();
      moveHighlight("last");
    } else if (e.key === "Enter") {
      if (highlightedIdx >= 0 && filteredOptions[highlightedIdx] && !filteredOptions[highlightedIdx].disabled) {
        e.preventDefault();
        handleSelect(filteredOptions[highlightedIdx].value);
      }
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const groups: Array<{ group?: string; items: Array<OptionItem & { flatIndex: number }> }> = [];
  filteredOptions.forEach((item, flatIndex) => {
    const last = groups[groups.length - 1];
    if (last && last.group === item.group) {
      last.items.push({ ...item, flatIndex });
    } else {
      groups.push({ group: item.group, items: [{ ...item, flatIndex }] });
    }
  });

  const isTransparentTrigger = className.includes("bg-transparent");
  const resolvedContainerClass =
    containerClassName !== undefined
      ? containerClassName
      : className.includes("w-auto") || (className.includes("rounded-full") && !className.includes("w-full"))
        ? "w-auto"
        : "w-full";

  const sheetTitle =
    ariaLabel ||
    title ||
    (placeholder !== "Select..." ? placeholder : options[0]?.value === "" ? options[0].label.replace(/^-+\s*|\s*-+$/g, "") : "Choose Option");

  const renderOptionsList = (mobile: boolean) => (
    <div
      ref={listRef}
      style={{
        maxHeight: mobile ? undefined : `${coords.maxListHeight}px`,
        WebkitOverflowScrolling: "touch",
      }}
      className={
        mobile
          ? "flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y py-1.5 divide-y divide-slate-100/70"
          : "py-1 overflow-y-auto overscroll-contain touch-pan-y"
      }
    >
      {filteredOptions.length === 0 ? (
        <div className="px-4 py-6 text-center text-xs text-slate-500">
          No options match &ldquo;{searchQuery}&rdquo;
        </div>
      ) : (
        groups.map((grp, gIdx) => (
          <div key={gIdx}>
            {grp.group && (
              <div className="sticky top-0 z-10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/95 backdrop-blur-xs border-y border-slate-100 first:border-t-0">
                {grp.group}
              </div>
            )}
            {grp.items.map((opt) => {
              const isSelected = opt.value === currentVal;
              const isHighlighted = opt.flatIndex === highlightedIdx;
              return (
                <button
                  key={`${grp.group || "root"}-${opt.flatIndex}-${opt.value}`}
                  ref={(el) => {
                    optionRefs.current[opt.flatIndex] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => {
                    if (!opt.disabled) setHighlightedIdx(opt.flatIndex);
                  }}
                  onClick={() => {
                    if (!opt.disabled) handleSelect(opt.value);
                  }}
                  className={`w-full text-left flex items-center justify-between gap-2.5 transition touch-pan-y ${
                    mobile ? "px-4 py-3 text-[13px] leading-snug" : "px-3.5 py-2 text-xs"
                  } ${
                    opt.disabled
                      ? "text-slate-400 cursor-not-allowed bg-slate-50/50"
                      : isSelected
                        ? "bg-slate-900 text-white font-semibold"
                        : isHighlighted
                          ? "bg-slate-100 text-slate-950 font-medium"
                          : "text-slate-700 hover:bg-slate-50 hover:text-slate-950 font-medium"
                  }`}
                >
                  <span className={mobile ? "break-words flex-1" : "truncate"}>{opt.label}</span>
                  {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        ))
      )}
    </div>
  );

  const renderSearchHeader = (mobile: boolean) =>
    showSearch && (
      <div className={`${mobile ? "px-4 pb-2.5 pt-1" : "p-2"} border-b border-slate-100 bg-slate-50/70 shrink-0`}>
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setHighlightedIdx(0);
            }}
            placeholder={searchPlaceholder}
            className={`w-full pl-8 pr-8 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 ${
              mobile ? "py-2.5 text-[13px]" : "py-1.5 text-xs"
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                searchInputRef.current?.focus({ preventScroll: true });
              }}
              className="absolute right-2.5 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );

  return (
    <div ref={containerRef} className={`relative ${resolvedContainerClass}`} onKeyDown={handleKeyDown}>
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={selectedOption ? selectedOption.value : ""}
          onChange={() => {}}
          className="sr-only pointer-events-none left-1/2 top-1/2"
        />
      )}
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          if (!open) updatePosition();
          setOpen((prev) => !prev);
        }}
        className={`w-full flex items-center justify-between gap-2 text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          isTransparentTrigger ? "" : "hover:border-slate-300"
        } ${className} ${
          open ? (isTransparentTrigger ? "text-slate-950" : "ring-2 ring-slate-900/15 border-slate-900") : ""
        }`}
      >
        <span className={`truncate ${!selectedOption ? "text-slate-400 font-normal" : ""}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-slate-900" : "text-slate-400"
          }`}
        />
      </button>

      {open &&
        mounted &&
        createPortal(
          isMobileSheet ? (
            <div
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[10000] bg-slate-950/45 backdrop-blur-[1px] flex items-end justify-center"
            >
              <div
                ref={menuRef}
                role="listbox"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={handleKeyDown}
                className="w-full max-h-[78dvh] bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] animate-crm-sheet-up"
              >
                <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mt-2.5 mb-1 shrink-0" />
                <div className="px-4 py-2 flex items-center justify-between gap-2 border-b border-slate-100 shrink-0">
                  <span className="text-xs font-extrabold text-slate-900 truncate">{sheetTitle}</span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 shrink-0"
                    aria-label="Close options"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {renderSearchHeader(true)}
                {renderOptionsList(true)}
              </div>
            </div>
          ) : (
            <div
              ref={menuRef}
              role="listbox"
              onKeyDown={handleKeyDown}
              style={{
                position: "fixed",
                top: coords.openUp ? undefined : coords.top,
                bottom: coords.openUp ? coords.bottom : undefined,
                left: coords.left,
                width: coords.width,
                zIndex: 9999,
              }}
              className="bg-white rounded-xl border border-slate-200/95 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5 overflow-hidden animate-crm-fade-up"
            >
              {renderSearchHeader(false)}
              {renderOptionsList(false)}
            </div>
          ),
          document.body
        )}
    </div>
  );
};

interface CustomSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: Array<{ value: string | number; label: string; disabled?: boolean }>;
  containerClassName?: string;
  searchable?: boolean | "auto";
  placeholder?: string;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  label,
  options,
  value,
  onChange,
  className = "",
  containerClassName = "",
  disabled,
  required,
  searchable = "auto",
  placeholder,
}) => {
  return (
    <div className={`relative ${containerClassName}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 mb-1.5 tracking-tight">
          {label}
        </label>
      )}
      <ModernSelect
        value={value as string | number}
        onChange={onChange}
        disabled={disabled}
        required={required}
        searchable={searchable}
        placeholder={placeholder}
        className={`bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 shadow-xs ${className}`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </ModernSelect>
    </div>
  );
};
