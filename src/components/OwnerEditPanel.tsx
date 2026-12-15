'use client';

import { useState, useRef, useEffect } from 'react';
import { Settings, ChevronUp, ChevronDown, Edit, ExternalLink, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface EditBlock {
  label: string;
  editUrl?: string;
  description?: string;
  /** Called when clicked; enables instant in-place editing instead of navigation */
  onEdit?: () => void;
}

interface OwnerEditPanelProps {
  isOwner: boolean;
  blocks: EditBlock[];
  /** Leave room for the view-as-visitor button on the left */
  besideEye?: boolean;
}

export default function OwnerEditPanel({ isOwner, blocks, besideEye = false }: OwnerEditPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close the panel on an outside click or Escape
  useEffect(() => {
    if (!isExpanded) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsExpanded(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExpanded(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isExpanded]);

  if (!isOwner || !blocks || blocks.length === 0) return null;

  return (
    <div
      ref={panelRef}
      className={`fixed z-[60] flex flex-col items-start bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6 ${
        besideEye ? "left-[4.25rem] md:left-[5.25rem]" : "left-3 md:left-6"
      }`}
    >
      {/* Dropdown opens above the trigger */}
      {isExpanded && (
        <div className="mb-2 w-80 max-w-[min(22rem,calc(100vw-5.75rem))] overflow-hidden rounded-3xl border border-pgreen/15 bg-white shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/70 px-4 py-2.5">
            <span className="text-xs font-bold text-dblue">Quick edit</span>
            <span className="text-[0.6875rem] font-medium text-gray-500">{blocks.length} items</span>
          </div>

          <div className="max-h-[calc(100vh-14rem)] overflow-y-auto p-3 space-y-2.5">
            {blocks.map((block, index) =>
              block.onEdit ? (
                <button
                  key={index}
                  type="button"
                  onClick={block.onEdit}
                  className="group/item w-full text-left"
                >
                  <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-cream/70 p-3 transition-colors hover:border-pgreen/30 hover:bg-fgreen/5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Edit size={14} className="text-pgreen flex-shrink-0" />
                        <span className="text-sm font-bold text-dblue truncate">
                          {block.label}
                        </span>
                        <span className="text-[0.625rem] font-bold uppercase tracking-wider text-pgreen bg-fgreen/10 px-1.5 py-0.5 rounded">
                          Edit now
                        </span>
                      </div>
                      {block.description && (
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {block.description}
                        </p>
                      )}
                    </div>
                    <ChevronRight size={14} className="text-gray-400 group-hover/item:text-pgreen transition-colors flex-shrink-0 ml-2" />
                  </div>
                </button>
              ) : (
                <Link
                  key={index}
                  href={block.editUrl || '#'}
                  className="block group/item"
                >
                  <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-cream/70 p-3 transition-colors hover:border-pgreen/30 hover:bg-fgreen/5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Edit size={14} className="text-pgreen flex-shrink-0" />
                        <span className="text-sm font-bold text-dblue truncate">
                          {block.label}
                        </span>
                      </div>
                      {block.description && (
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {block.description}
                        </p>
                      )}
                    </div>
                    <ExternalLink size={14} className="text-gray-400 group-hover/item:text-pgreen transition-colors flex-shrink-0 ml-2" />
                  </div>
                </Link>
              )
            )}
          </div>
        </div>
      )}

      {/* Trigger: a round [⚙] icon that slides out to "Quick edit" on hover */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className={`group flex h-12 items-center overflow-hidden rounded-full bg-gradient-to-r from-pgreen to-fgreen text-white shadow-lg transition-all duration-300 ease-out hover:from-pgreen/90 hover:to-fgreen/90 hover:shadow-xl ${
          isExpanded
            ? "w-auto max-w-[16rem] px-4"
            : "w-auto max-w-[3rem] hover:max-w-[16rem] px-[14px] hover:px-4"
        }`}
        title={isExpanded ? "Close quick edit" : "Quick edit"}
        aria-label={isExpanded ? "Close quick edit" : "Quick edit"}
        aria-expanded={isExpanded}
      >
        <div className="flex items-center justify-center shrink-0">
          <Settings
            size={20}
            className={`shrink-0 transition-transform duration-300 ${
              isExpanded ? "rotate-90" : "group-hover:rotate-45"
            }`}
          />
        </div>

        <span
          className={`overflow-hidden whitespace-nowrap text-sm font-bold transition-all duration-300 ease-out ${
            isExpanded
              ? "max-w-[10rem] opacity-100 ml-2"
              : "max-w-0 opacity-0 ml-0 group-hover:max-w-[10rem] group-hover:opacity-100 group-hover:ml-2"
          }`}
        >
          Quick edit
        </span>

        <div
          className={`overflow-hidden transition-all duration-300 ease-out shrink-0 ${
            isExpanded
              ? "max-w-[2rem] opacity-100 ml-2"
              : "max-w-0 opacity-0 ml-0 group-hover:max-w-[2rem] group-hover:opacity-100 group-hover:ml-2"
          }`}
        >
          {isExpanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </div>
      </button>
    </div>
  );
}
