import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { SavePresetDialog } from '@/components/save-preset-dialog';
import { DeletePresetDialog } from '@/components/delete-preset-dialog';
import { api, type Preset } from '@/lib/serverComm';
import { Plus, Pencil, Trash2, ChevronDown } from 'lucide-react';

interface PresetSelectorProps {
  selectedPresetId?: string | null;
  onPresetSelect: (preset: Preset | null) => void;
  getCurrentConfiguration: () => any;
  onConfigurationChange?: (configuration: any) => void;
  presets?: Preset[];
  loading?: boolean;
  onPresetsChange?: () => Promise<void>;
}

export function PresetSelector({
  selectedPresetId,
  onPresetSelect,
  getCurrentConfiguration,
  onConfigurationChange,
  presets: presetsProp,
  loading: loadingProp,
  onPresetsChange,
}: PresetSelectorProps) {
  const [internalPresets, setInternalPresets] = useState<Preset[]>([]);
  const [internalLoading, setInternalLoading] = useState(true);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingPreset, setEditingPreset] = useState<Preset | null>(null);
  const [deletingPreset, setDeletingPreset] = useState<Preset | null>(null);

  // Use props if provided, otherwise use internal state
  const presets = presetsProp ?? internalPresets;
  const loading = loadingProp ?? internalLoading;

  const selectedPreset = presets.find((p) => p.id === selectedPresetId);

  useEffect(() => {
    if (!presetsProp && !onPresetsChange) {
      loadPresets();
    }
  }, []);

  const loadPresets = async () => {
    try {
      setInternalLoading(true);
      const response = await api.getPresets();
      setInternalPresets(response.presets);
    } catch (error) {
      console.error('Error loading presets:', error);
    } finally {
      setInternalLoading(false);
    }
  };

  const handleAddPreset = () => {
    setEditingPreset(null);
    setSaveDialogOpen(true);
  };

  const handleEditPreset = (preset: Preset, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPreset(preset);
    setSaveDialogOpen(true);
  };

  const handleDeletePreset = (preset: Preset, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingPreset(preset);
    setDeleteDialogOpen(true);
  };

  const handleSavePreset = async (name: string, overwriteConfig: boolean) => {
    const configuration = getCurrentConfiguration();
    
    if (editingPreset) {
      await api.updatePreset(editingPreset.id, name, configuration, overwriteConfig);
    } else {
      await api.createPreset(name, configuration);
    }
    
    if (onPresetsChange) {
      await onPresetsChange();
    } else {
      await loadPresets();
    }
    setSaveDialogOpen(false);
    setEditingPreset(null);
  };

  const handleDeletePresetConfirm = async () => {
    if (!deletingPreset) return;
    
    await api.deletePreset(deletingPreset.id);
    
    if (onPresetsChange) {
      await onPresetsChange();
    } else {
      await loadPresets();
    }
    
    if (selectedPresetId === deletingPreset.id) {
      onPresetSelect(null);
    }
    
    setDeleteDialogOpen(false);
    setDeletingPreset(null);
  };

  const handlePresetSelect = (preset: Preset) => {
    onPresetSelect(preset);
    if (onConfigurationChange) {
      onConfigurationChange(preset.configuration);
    }
  };

  const existingNames = presets.map((p) => p.name);

  return (
    <>
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="min-w-[200px] justify-between">
              <span className="truncate">
                {selectedPreset ? selectedPreset.name : 'Data Preset'}
              </span>
              <ChevronDown className="ml-2 h-4 w-4 shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[200px]">
            {presets.length === 0 && !loading && (
              <DropdownMenuItem disabled>No presets</DropdownMenuItem>
            )}
            {presets.map((preset) => (
              <DropdownMenuItem
                key={preset.id}
                onClick={() => handlePresetSelect(preset)}
                className="flex items-center justify-between group"
              >
                <span className="flex-1 truncate">{preset.name}</span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                  <button
                    className="p-1 hover:bg-accent rounded"
                    onClick={(e) => handleEditPreset(preset, e)}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    className="p-1 hover:bg-accent rounded"
                    onClick={(e) => handleDeletePreset(preset, e)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </DropdownMenuItem>
            ))}
            {presets.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem onClick={handleAddPreset}>
              <Plus className="mr-2 h-4 w-4" />
              Add Preset
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {selectedPreset && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={(e) => {
                e.stopPropagation();
                setEditingPreset(selectedPreset);
                setSaveDialogOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={(e) => {
                e.stopPropagation();
                setDeletingPreset(selectedPreset);
                setDeleteDialogOpen(true);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
        <Button onClick={handleAddPreset} size="default">
          <Plus className="h-4 w-4" />
          Add Preset
        </Button>
      </div>

      <SavePresetDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        onSave={handleSavePreset}
        editingPreset={editingPreset}
        existingNames={existingNames}
      />

      <DeletePresetDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onDelete={handleDeletePresetConfirm}
        presetName={deletingPreset?.name}
      />
    </>
  );
}

