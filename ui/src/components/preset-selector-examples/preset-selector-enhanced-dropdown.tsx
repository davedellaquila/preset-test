import { useState } from 'react';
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
import { Plus, Pencil, Trash2, ChevronDown, Check } from 'lucide-react';

interface PresetSelectorProps {
  selectedPresetId?: string | null;
  onPresetSelect: (preset: Preset | null) => void;
  getCurrentConfiguration: () => any;
  onConfigurationChange?: (configuration: any) => void;
  presets?: Preset[];
  loading?: boolean;
  onPresetsChange?: () => Promise<void>;
}

export function PresetSelectorEnhancedDropdown({
  selectedPresetId,
  onPresetSelect,
  getCurrentConfiguration,
  onConfigurationChange,
  presets: presetsProp = [],
  loading: loadingProp = false,
  onPresetsChange,
}: PresetSelectorProps) {
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingPreset, setEditingPreset] = useState<Preset | null>(null);
  const [deletingPreset, setDeletingPreset] = useState<Preset | null>(null);

  const selectedPreset = presetsProp.find((p) => p.id === selectedPresetId);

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
    }
    setSaveDialogOpen(false);
    setEditingPreset(null);
  };

  const handleDeletePresetConfirm = async () => {
    if (!deletingPreset) return;
    
    await api.deletePreset(deletingPreset.id);
    
    if (onPresetsChange) {
      await onPresetsChange();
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

  const existingNames = presetsProp.map((p) => p.name);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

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
          <DropdownMenuContent align="start" className="w-[280px]">
            {presetsProp.length === 0 && !loadingProp && (
              <DropdownMenuItem disabled>No presets</DropdownMenuItem>
            )}
            {presetsProp.map((preset) => {
              const isSelected = preset.id === selectedPresetId;
              return (
                <DropdownMenuItem
                  key={preset.id}
                  onClick={() => handlePresetSelect(preset)}
                  className="flex items-center justify-between py-2.5"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{preset.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatDate(preset.updated_at)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => handleEditPreset(preset, e)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={(e) => handleDeletePreset(preset, e)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </DropdownMenuItem>
              );
            })}
            {presetsProp.length > 0 && <DropdownMenuSeparator />}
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

