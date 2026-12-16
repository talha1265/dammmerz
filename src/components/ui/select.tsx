"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";

interface OptionItem {
  value: string;
  label: string;
  group?: string;
}

interface ModernSelectProps {
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  children?: React.ReactNode;
  placeholder?: string;
}

function extractOptions(children: React.ReactNode, groupName?: string): OptionItem[] {
  const items: OptionItem[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === "optgroup") {
      const props = child.props as { label?: string; children?: React.ReactNode };
      items.push(...extractOptions(props.children, props.label));
    } else if (child.type === "option") {
      const props = child.props as { value?: string | number; children?: React.ReactNode };
      const val = props.value !== undefined ? String(props.value) : "";
      const lbl =
        typeof props.children === "string" || typeof props.children === "number"
          ? String(props.children)
          : React.Children.toArray(props.children).join("");
      items.push({ value: val, label: lbl, group: groupName });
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
  disabled = false,
  required = false,
  children,
  placeholder = "Select...",
}) => {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top: number; bottom: number; left: number; width: number; openUp: boolean }>({
    top: 0,
    bottom: 0,
    left: 12,
    width: 220,
    openUp: false,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const options = extractOptions(children);
  const currentVal = value !== undefined && value !== null ? String(value) : "";
  const selectedOption = options.find((o) => o.value === currentVal);

  const updatePosition = () => {
    if (!buttonRef.current || typeof window === "undefined") return;
    const rect = buttonRef.current.getBoundingClientRect();
    const width = Math.max(rect.width, 200);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 220 && rect.top > 220;
    const clampedLeft = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    setCoords({
      top: rect.bottom + 6,
      bottom: window.innerHeight - rect.top + 6,
      left: clampedLeft,
      width,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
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
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleScrollOrResize = () => updatePosition();

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open]);

  const handleSelect = (val: string) => {
    setOpen(false);
    if (onChange) {
      const syntheticEvent = {
        target: { value: val },
        currentTarget: { value: val },
      } as React.ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
  };

  const groups: Array<{ group?: string; items: OptionItem[] }> = [];
  for (const item of options) {
    const last = groups[groups.length - 1];
    if (last && last.group === item.group) {
      last.items.push(item);
    } else {
      groups.push({ group: item.group, items: [item] });
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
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
        onClick={() => {
          if (disabled) return;
          if (!open) updatePosition();
          setOpen((prev) => !prev);
        }}
        className={`w-full flex items-center justify-between gap-2 text-left transition cursor-pointer disabled:opacity-50 ${className} ${
          open ? "ring-2 ring-slate-900 border-slate-900" : ""
        }`}
      >
        <span className={`truncate ${!selectedOption ? "text-slate-400" : ""}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-slate-800" : ""
          }`}
        />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.openUp ? undefined : coords.top,
              bottom: coords.openUp ? coords.bottom : undefined,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl py-1.5 max-h-60 overflow-y-auto animate-crm-fade-up"
          >
            {groups.map((grp, gIdx) => (
              <div key={gIdx}>
                {grp.group && (
                  <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/80">
                    {grp.group}
                  </div>
                )}
                {grp.items.map((opt) => {
                  const isSelected = opt.value === currentVal;
                  return (
                    <button
                      key={`${grp.group || "root"}-${opt.value}-${opt.label}`}
                      type="button"
                      onClick={() => handleSelect(opt.value)}
                      className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between gap-2 transition ${
                        isSelected
                          ? "bg-slate-900 text-white font-semibold"
                          : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 font-medium"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
};

interface CustomSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: Array<{ value: string | number; label: string }>;
  containerClassName?: string;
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
        className={`bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 shadow-xs hover:border-slate-300 ${className}`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </ModernSelect>
    </div>
  );
};
