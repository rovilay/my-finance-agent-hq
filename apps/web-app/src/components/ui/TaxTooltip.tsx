'use client';

import React, { useState, useRef, useEffect } from 'react';
import { cnsMerge } from '@/lib/utils';
import { HelpCircle, Info, BookOpen, ExternalLink } from 'lucide-react';

interface TooltipProps {
  term: string;
  description: string;
  example?: string;
  link?: string;
  children: React.ReactNode;
  className?: string;
  icon?: 'help' | 'info' | 'book';
}

export const TaxTooltip: React.FC<TooltipProps> = ({
  term,
  description,
  example,
  link,
  children,
  icon = 'help',
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [vPos, setVPos] = useState<'top' | 'bottom'>('bottom');
  const [hPos, setHPos] = useState<'left' | 'center' | 'right'>('left');
  const triggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const spaceRight = window.innerWidth - rect.left;
      const spaceLeft = rect.right;

      // 1. Vertical check
      setVPos(spaceBelow < 250 && spaceAbove > spaceBelow ? 'top' : 'bottom');

      // 2. Horizontal check (tooltip width is ~288px / w-72)
      if (spaceRight < 340 && spaceLeft > 340) {
        setHPos('right'); // Near right edge -> align right
      } else if (rect.left > 180 && spaceRight > 180) {
        setHPos('center'); // Plenty of room on both sides -> center
      } else {
        setHPos('left'); // Near left edge -> align left
      }
    }
  }, [isOpen]);

  const IconComponent = {
    help: HelpCircle,
    info: Info,
    book: BookOpen,
  }[icon];

  const horizontalClasses = {
    left: 'left-0',
    center: 'left-1/2 -translate-x-1/2',
    right: 'right-0',
  }[hPos];

  const arrowHorizontalClasses = {
    left: 'left-4',
    center: 'left-1/2 -translate-x-1/2',
    right: 'right-4',
  }[hPos];

  return (
    <div className="relative inline-block group">
      <div
        ref={triggerRef}
        className="inline-flex items-center gap-1 cursor-help group"
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="border-b border-dotted border-neutral-400 group-hover:border-primary-500 transition-colors">
          {children}
        </span>
        <IconComponent className="w-4 h-4 text-neutral-400 group-hover:text-primary-500 transition-colors shrink-0" />
      </div>

      {/* Fixed: Changed !isOpen to isOpen */}
      {isOpen && (
        <>
          {/* Backdrop for mobile */}
          <div className="fixed inset-0 z-40 md:hidden" onClick={() => setIsOpen(false)} />

          {/* Tooltip */}
          <div
            className={cnsMerge(
              'absolute z-50 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-lg shadow-xl border border-neutral-200 p-4',
              'animate-in fade-in-0 zoom-in-95 duration-200',
              vPos === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2',
              className,
              horizontalClasses
            )}
          >
            {/* Arrow */}
            <div
              className={cnsMerge(
                'absolute w-3 h-3 bg-white border-neutral-200 rotate-45',
                vPos === 'bottom'
                  ? 'top-0 -translate-y-1/2 border-t border-l'
                  : 'bottom-0 translate-y-1/2 border-b border-r',
                arrowHorizontalClasses
              )}
            />

            <div className="relative">
              <h4 className="font-semibold text-primary-900 mb-2 text-sm">{term}</h4>
              <p className="text-sm text-neutral-700 mb-2 leading-relaxed">{description}</p>

              {example && (
                <div className="mt-3 p-3 bg-blue-50 rounded-md border border-blue-200">
                  <p className="text-xs font-medium text-blue-900 mb-1">💡 Example:</p>
                  <p className="text-xs text-blue-800 leading-relaxed">{example}</p>
                </div>
              )}

              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors"
                  onClick={e => e.stopPropagation()}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Learn more on CRA website
                </a>
              )}

              {/* Mobile close button */}
              <button
                onClick={() => setIsOpen(false)}
                className="md:hidden absolute top-0 right-0 text-neutral-400 hover:text-neutral-600"
              >
                ✕
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TaxTooltip;
