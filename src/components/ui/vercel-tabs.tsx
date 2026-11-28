import * as React from "react";
import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";

export interface Tab {
  id: string;
  label: string;
}

export interface TabsProps extends React.HTMLAttributes<HTMLDivElement> {
  tabs: Tab[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
}

const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ className, tabs, activeTab, onTabChange, ...props }, ref) => {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const [uncontrolledIndex, setUncontrolledIndex] = useState(0);
    const [hoverStyle, setHoverStyle] = useState<React.CSSProperties>({});
    const [activeStyle, setActiveStyle] = useState<React.CSSProperties>({
      left: "0px",
      width: "0px",
    });
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const controlledIndex = activeTab
      ? tabs.findIndex((tab) => tab.id === activeTab)
      : -1;
    const activeIndex = controlledIndex >= 0 ? controlledIndex : uncontrolledIndex;

    const updateActiveIndicator = useCallback(() => {
      const activeElement = tabRefs.current[activeIndex];
      if (activeElement) {
        const { offsetLeft, offsetWidth } = activeElement;
        setActiveStyle({
          left: `${offsetLeft}px`,
          width: `${offsetWidth}px`,
        });
      }
    }, [activeIndex]);

    useEffect(() => {
      if (hoveredIndex !== null) {
        const hoveredElement = tabRefs.current[hoveredIndex];
        if (hoveredElement) {
          const { offsetLeft, offsetWidth } = hoveredElement;
          setHoverStyle({
            left: `${offsetLeft}px`,
            width: `${offsetWidth}px`,
          });
        }
      }
    }, [hoveredIndex]);

    useEffect(() => {
      const frame = requestAnimationFrame(updateActiveIndicator);
      return () => cancelAnimationFrame(frame);
    }, [updateActiveIndicator, tabs]);

    useEffect(() => {
      window.addEventListener("resize", updateActiveIndicator);
      return () => window.removeEventListener("resize", updateActiveIndicator);
    }, [updateActiveIndicator]);

    return (
      <div
        ref={ref}
        className={cn(
          "relative max-w-full overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          className,
        )}
        {...props}
      >
        <div className="relative inline-flex min-w-max border-b border-border-subtle pb-1.5">
          {/* Hover Highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 h-[36px] rounded-[6px] bg-forest/8 transition-all duration-300 ease-out"
            style={{
              ...hoverStyle,
              opacity: hoveredIndex !== null ? 1 : 0,
            }}
          />

          {/* Active Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[-1px] h-[2px] bg-terracotta transition-all duration-300 ease-out"
            style={activeStyle}
          />

          {/* Tabs */}
          <div role="tablist" className="relative flex items-center space-x-[4px]">
            {tabs.map((tab, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  className={cn(
                    "flex h-[36px] cursor-pointer items-center justify-center rounded-[6px] px-3 text-sm font-medium leading-5 whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta",
                    isActive
                      ? "text-forest"
                      : "text-charcoal-muted hover:text-forest",
                  )}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onFocus={() => setHoveredIndex(index)}
                  onBlur={() => setHoveredIndex(null)}
                  onClick={() => {
                    setUncontrolledIndex(index);
                    onTabChange?.(tab.id);
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  },
);
Tabs.displayName = "Tabs";

export { Tabs };
export default Tabs;
