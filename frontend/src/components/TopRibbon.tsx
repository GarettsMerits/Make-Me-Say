/**
 * Fixed top navigation ribbon component with page navigation, dark mode toggle,
 * and logout functionality. Stays anchored to the top of the viewport and
 * includes animated tab indicators and hover effects.
 * 
 * COMPONENT STRUCTURE:
 * - This parent component handles layout and composition
 * - Sub-components (NavigationTabs, RibbonControls) handle their own rendering
 * - State management is still centralized in Zustand store
 * - Each piece is independently testable and maintainable
 */
import React from 'react';
import { useUIStore } from '../store';
import NavigationTabs from './TopRibbon/NavigationTabs';
import RibbonControls from './TopRibbon/RibbonControls';

/**
 * Props interface
 * 
 * TYPESCRIPT OPTIONAL PROPS:
 * - Parent components can provide this callback or omit it
 */
interface TopRibbonProps {
  onLogout?: () => void;
}

/**
 * COMPOSITION PATTERN:
 * - Parent manages state (via Zustand)
 * - Children receive only what they need via props
 */
const TopRibbon: React.FC<TopRibbonProps> = ({ onLogout }) => {
  // Pull state and actions from Zustand UI store
  // STORE SEPARATION: Only UI-related state, not game state
  // Component only re-renders when UI preferences change, not when game state changes
  const { isDarkMode, currentPage, setCurrentPage, toggleDarkMode } = useUIStore();

  return (
    // Dark mode wrapper - applies 'dark' class to enable Tailwind's dark mode variants
    // TAILWIND DARK MODE: When this class is present, all dark: prefixed styles activate
    <div className={`${isDarkMode ? 'dark' : ''}`}>
      
      {/* 
        Fixed header container
        POSITIONING:
        - fixed: removes from normal document flow, positioned relative to viewport
        - top-0 left-0 right-0: stretches across entire top edge
        - z-50: stacking order ensures it stays above other content (z-index: 50)
      */}
      <div className="z-40 min-w-0 shrink-0 overflow-x-hidden border-b border-gray-200 bg-layer-2-light transition-colors dark:border-gray-800 dark:bg-layer-2-dark">
        
        {/* Content wrapper with max width and responsive padding */}
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
          {/* Equal side columns keep the tabs centered once the labels collapse to icons. */}
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] items-center h-16 min-w-0">
            <div className="min-w-0 justify-self-start">
              <h1 className="hidden lg:block text-xl font-bold text-gray-900 dark:text-gray-100">
                Make Me Say
              </h1>
            </div>

            <NavigationTabs
              currentPage={currentPage}
              onPageChange={setCurrentPage}
            />

            <div className="col-start-3 justify-self-end">
              <RibbonControls
                isDarkMode={isDarkMode}
                onToggleDarkMode={toggleDarkMode}
                onLogout={onLogout}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopRibbon;