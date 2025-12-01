import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/serverComm';
import { useEffect, useState } from 'react';
import { PresetSelector } from '@/components/preset-selector';
import { PresetSelectorCardGrid } from '@/components/preset-selector-examples/preset-selector-card-grid';
import { PresetSelectorList } from '@/components/preset-selector-examples/preset-selector-list';
import { PresetSelectorTabs } from '@/components/preset-selector-examples/preset-selector-tabs';
import { PresetSelectorEnhancedDropdown } from '@/components/preset-selector-examples/preset-selector-enhanced-dropdown';
import { PresetSelectorInlineEdit } from '@/components/preset-selector-examples/preset-selector-inline-edit';
import { type Preset } from '@/lib/serverComm';

export function Home() {
  const { user } = useAuth();
  const [serverUserInfo, setServerUserInfo] = useState(null);
  const [serverError, setServerError] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<Preset | null>(null);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetsLoading, setPresetsLoading] = useState(true);
  const [configuration, setConfiguration] = useState<any>({
    // Mock configuration - in a real app, this would be the actual view configuration
    filters: [],
    sortBy: 'name',
    viewMode: 'list',
    columns: ['name', 'date'],
  });

  useEffect(() => {
    async function fetchUserInfo() {
      if (user) {
        try {
          const data = await api.getCurrentUser();
          setServerUserInfo(data);
          setServerError('');
        } catch (error) {
          setServerError('Failed to fetch user info from server');
          console.error('Server error:', error);
        }
      }
    }
    fetchUserInfo();
  }, [user]);

  useEffect(() => {
    if (user) {
      loadPresets();
    }
  }, [user]);

  const loadPresets = async () => {
    try {
      setPresetsLoading(true);
      const response = await api.getPresets();
      setPresets(response.presets);
    } catch (error) {
      console.error('Error loading presets:', error);
    } finally {
      setPresetsLoading(false);
    }
  };

  const getCurrentConfiguration = () => {
    return configuration;
  };

  const handleConfigurationChange = (newConfiguration: any) => {
    setConfiguration(newConfiguration);
  };

  return (
    <div className="container mx-auto p-6">
      <div className="space-y-6">
        <div className="space-y-4 text-center">
          <h1 className="text-3xl font-bold">Preset Design Examples</h1>
          <p className="text-muted-foreground">
            Compare different preset selector designs with accessible edit/delete functionality
          </p>
        </div>

        <div className="max-w-7xl mx-auto space-y-8">
          {/* Original Dropdown Design */}
          <div className="p-6 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Example 1: Original Dropdown</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Current implementation with dropdown menu. Edit/delete buttons appear on hover in dropdown and next to selected preset.
            </p>
            <PresetSelector
              selectedPresetId={selectedPreset?.id || null}
              onPresetSelect={setSelectedPreset}
              getCurrentConfiguration={getCurrentConfiguration}
              onConfigurationChange={handleConfigurationChange}
              presets={presets}
              loading={presetsLoading}
              onPresetsChange={loadPresets}
            />
          </div>

          {/* Card Grid Design */}
          <div className="p-6 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Example 2: Card Grid Layout</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Presets displayed as cards in a responsive grid. Edit/delete buttons always visible on each card. Click card to select.
            </p>
            <PresetSelectorCardGrid
              selectedPresetId={selectedPreset?.id || null}
              onPresetSelect={setSelectedPreset}
              getCurrentConfiguration={getCurrentConfiguration}
              onConfigurationChange={handleConfigurationChange}
              presets={presets}
              loading={presetsLoading}
              onPresetsChange={loadPresets}
            />
          </div>

          {/* List Design */}
          <div className="p-6 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Example 3: Vertical List</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Presets displayed as a vertical list with radio button selection. Edit/delete buttons always visible on each row.
            </p>
            <PresetSelectorList
              selectedPresetId={selectedPreset?.id || null}
              onPresetSelect={setSelectedPreset}
              getCurrentConfiguration={getCurrentConfiguration}
              onConfigurationChange={handleConfigurationChange}
              presets={presets}
              loading={presetsLoading}
              onPresetsChange={loadPresets}
            />
          </div>

          {/* Tabs Design */}
          <div className="p-6 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Example 4: Horizontal Tabs</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Presets displayed as horizontal tabs. Edit/delete accessible via dropdown menu on each tab (hover to reveal).
            </p>
            <PresetSelectorTabs
              selectedPresetId={selectedPreset?.id || null}
              onPresetSelect={setSelectedPreset}
              getCurrentConfiguration={getCurrentConfiguration}
              onConfigurationChange={handleConfigurationChange}
              presets={presets}
              loading={presetsLoading}
              onPresetsChange={loadPresets}
            />
          </div>

          {/* Enhanced Dropdown Design */}
          <div className="p-6 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Example 5: Enhanced Dropdown</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Improved dropdown with preset metadata and always-visible edit/delete buttons in each dropdown item.
            </p>
            <PresetSelectorEnhancedDropdown
              selectedPresetId={selectedPreset?.id || null}
              onPresetSelect={setSelectedPreset}
              getCurrentConfiguration={getCurrentConfiguration}
              onConfigurationChange={handleConfigurationChange}
              presets={presets}
              loading={presetsLoading}
              onPresetsChange={loadPresets}
            />
          </div>

          {/* Inline Edit Design */}
          <div className="p-6 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Example 6: Inline Edit</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Vertical list with inline editing capability. Click the edit button to edit the preset name directly in place without opening a dialog. Press Enter to save or Escape to cancel.
            </p>
            <PresetSelectorInlineEdit
              selectedPresetId={selectedPreset?.id || null}
              onPresetSelect={setSelectedPreset}
              getCurrentConfiguration={getCurrentConfiguration}
              onConfigurationChange={handleConfigurationChange}
              presets={presets}
              loading={presetsLoading}
              onPresetsChange={loadPresets}
            />
          </div>

          {/* Current Configuration Display */}
          <div className="p-4 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Current Configuration</h2>
            <pre className="text-left bg-muted p-4 rounded text-sm overflow-auto">
              {JSON.stringify(configuration, null, 2)}
            </pre>
          </div>

          {serverError ? (
            <div className="p-4 border rounded-lg border-destructive">
              <p className="text-destructive">{serverError}</p>
            </div>
          ) : serverUserInfo ? (
            <div className="p-4 border rounded-lg">
              <h2 className="text-lg font-semibold mb-2">Server User Info</h2>
              <pre className="text-left bg-muted p-2 rounded text-sm">
                {JSON.stringify(serverUserInfo, null, 2)}
              </pre>
            </div>
          ) : (
            <p>Loading server info...</p>
          )}
        </div>
      </div>
    </div>
  );
} 