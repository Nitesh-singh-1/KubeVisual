"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps) {
  return (
    <div className={cn("flex items-center gap-1 border-b border-border-subtle bg-surface-200/40 px-3 pt-2", className)}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-t-lg transition-all relative border-t border-x",
              isActive
                ? "bg-surface-100 text-sky-400 border-border-subtle border-b-transparent shadow-sm z-10"
                : "text-slate-400 hover:text-slate-200 hover:bg-surface-50/50 border-transparent"
            )}
          >
            {tab.icon && <span className="w-3.5 h-3.5 flex items-center justify-center">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  "text-[10px] px-1.5 py-0.2 rounded-full font-mono",
                  isActive ? "bg-sky-500/20 text-sky-300" : "bg-surface-50 text-slate-400"
                )}
              >
                {tab.badge}
              </span>
            )}
            {isActive && <div className="absolute top-0 left-0 right-0 h-0.5 bg-sky-500 rounded-t-full" />}
          </button>
        );
      })}
    </div>
  );
}
