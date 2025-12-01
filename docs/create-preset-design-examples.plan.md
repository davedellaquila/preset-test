# Create Preset Design Examples

Create multiple design examples showcasing different UI patterns for the preset selector component, demonstrating various approaches to preset management and selection.

## Overview

Create 5-6 different design examples for the preset selector component, each showcasing a different UI pattern and interaction model. These examples will help demonstrate different approaches to preset management and selection, allowing users to see various design options.

## Implementation Plan

### 1. **Card Grid Layout** (`preset-selector-card-grid.tsx`)
   - Display presets as cards in a responsive grid
   - Each card shows preset name, description, and action buttons
   - Hover effects and visual feedback
   - Best for: Visual browsing and comparison

### 2. **Enhanced Dropdown** (`preset-selector-enhanced-dropdown.tsx`)
   - Improved dropdown with search/filter functionality
   - Grouped presets (e.g., by category or date)
   - Keyboard navigation support
   - Best for: Compact space, quick selection

### 3. **Inline Edit** (`preset-selector-inline-edit.tsx`)
   - Editable preset names directly in the selector
   - Click to edit, save/cancel actions
   - Real-time updates
   - Best for: Quick renaming without modals

### 4. **List View** (`preset-selector-list.tsx`)
   - Simple vertical list of presets
   - Expandable details for each preset
   - Drag-and-drop reordering (optional)
   - Best for: Simple, straightforward selection

### 5. **Tabbed Interface** (`preset-selector-tabs.tsx`)
   - Presets organized in tabs (e.g., "My Presets", "Shared", "Recent")
   - Tab-based navigation between preset groups
   - Best for: Organizing presets by category/type

### 6. **Modal/Sheet Selector** (Optional)
   - Full-screen or sheet-based preset browser
   - Rich preview and details
   - Best for: Detailed preset exploration

## Technical Approach

- Create example components in `ui/src/components/preset-selector-examples/`
- Each example should be self-contained and demonstrate a different pattern
- Use existing ShadCN components where possible
- Maintain consistency with current design system (Tailwind, theme support)
- Examples should work with existing preset data structure and API

## Files to Create

- `ui/src/components/preset-selector-examples/preset-selector-card-grid.tsx`
- `ui/src/components/preset-selector-examples/preset-selector-enhanced-dropdown.tsx`
- `ui/src/components/preset-selector-examples/preset-selector-inline-edit.tsx`
- `ui/src/components/preset-selector-examples/preset-selector-list.tsx`
- `ui/src/components/preset-selector-examples/preset-selector-tabs.tsx`

## Notes

- These are example/demo components, not replacements for the main preset selector
- Each should showcase best practices for that particular UI pattern
- Consider mobile responsiveness for each example
- Examples can reference the existing `preset-selector.tsx` for shared logic/utilities

---

**Status**: Plan created - ready for implementation

