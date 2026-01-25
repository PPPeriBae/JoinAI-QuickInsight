import React, { useState, useRef, useEffect } from 'react';

interface TooltipProps {
  content: string;
  children: React.ReactElement;
  position?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  delay?: number;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'top',
  align = 'center',
  delay = 200
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [adjustedPosition, setAdjustedPosition] = useState(position);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const showTooltip = () => {
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delay);
  };

  const hideTooltip = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(false);
  };

  // 检测并调整位置以防止超出页面
  useEffect(() => {
    if (isVisible && tooltipRef.current && triggerRef.current) {
      const tooltip = tooltipRef.current;
      const trigger = triggerRef.current;
      const tooltipRect = tooltip.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let newPosition = position;

      // 检查是否超出视口边界
      if (position === 'top' && tooltipRect.top < 0) {
        newPosition = 'bottom';
      } else if (position === 'bottom' && tooltipRect.bottom > viewportHeight) {
        newPosition = 'top';
      } else if (position === 'left' && tooltipRect.left < 0) {
        newPosition = 'right';
      } else if (position === 'right' && tooltipRect.right > viewportWidth) {
        newPosition = 'left';
      }

      setAdjustedPosition(newPosition);
    }
  }, [isVisible, position]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const getPositionClasses = () => {
    const isVertical = adjustedPosition === 'top' || adjustedPosition === 'bottom';
    const isHorizontal = adjustedPosition === 'left' || adjustedPosition === 'right';

    let positionClass = '';
    let alignClass = '';

    // 设置主位置
    if (adjustedPosition === 'top') positionClass = 'bottom-full mb-2';
    else if (adjustedPosition === 'bottom') positionClass = 'top-full mt-2';
    else if (adjustedPosition === 'left') positionClass = 'right-full mr-2';
    else if (adjustedPosition === 'right') positionClass = 'left-full ml-2';

    // 设置对齐
    if (isVertical) {
      if (align === 'start') alignClass = 'left-0';
      else if (align === 'end') alignClass = 'right-0';
      else alignClass = 'left-1/2 -translate-x-1/2';
    } else if (isHorizontal) {
      if (align === 'start') alignClass = 'top-0';
      else if (align === 'end') alignClass = 'bottom-0';
      else alignClass = 'top-1/2 -translate-y-1/2';
    }

    return `${positionClass} ${alignClass}`;
  };

  const getArrowClasses = () => {
    const isVertical = adjustedPosition === 'top' || adjustedPosition === 'bottom';
    const isHorizontal = adjustedPosition === 'left' || adjustedPosition === 'right';

    let positionClass = '';
    let alignClass = '';
    let borderClass = '';

    // 设置箭头主位置和边框颜色
    if (adjustedPosition === 'top') {
      positionClass = 'top-full';
      borderClass = 'border-l-transparent border-r-transparent border-b-transparent border-t-white dark:border-t-slate-800';
    } else if (adjustedPosition === 'bottom') {
      positionClass = 'bottom-full';
      borderClass = 'border-l-transparent border-r-transparent border-t-transparent border-b-white dark:border-b-slate-800';
    } else if (adjustedPosition === 'left') {
      positionClass = 'left-full';
      borderClass = 'border-t-transparent border-b-transparent border-r-transparent border-l-white dark:border-l-slate-800';
    } else if (adjustedPosition === 'right') {
      positionClass = 'right-full';
      borderClass = 'border-t-transparent border-b-transparent border-l-transparent border-r-white dark:border-r-slate-800';
    }

    // 设置箭头对齐
    if (isVertical) {
      if (align === 'start') alignClass = 'left-3';
      else if (align === 'end') alignClass = 'right-3';
      else alignClass = 'left-1/2 -translate-x-1/2';
    } else if (isHorizontal) {
      if (align === 'start') alignClass = 'top-3';
      else if (align === 'end') alignClass = 'bottom-3';
      else alignClass = 'top-1/2 -translate-y-1/2';
    }

    return `${positionClass} ${alignClass} ${borderClass}`;
  };

  return (
    <div
      ref={triggerRef}
      className="relative inline-block"
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
    >
      {children}

      {isVisible && (
        <div
          ref={tooltipRef}
          className={`
            absolute z-50 px-3 py-2 text-sm font-medium text-gray-800 dark:text-gray-200
            bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-gray-200 dark:border-slate-700
            whitespace-nowrap pointer-events-none
            animate-in fade-in zoom-in-95 duration-200
            ${getPositionClasses()}
          `}
        >
          {content}
          <div
            className={`
              absolute w-0 h-0 border-4
              ${getArrowClasses()}
            `}
          />
        </div>
      )}
    </div>
  );
};
