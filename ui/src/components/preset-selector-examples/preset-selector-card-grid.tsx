import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SavePresetDialog } from '@/components/save-preset-dialog';
import { DeletePresetDialog } from '@/components/delete-preset-dialog';
import { api, type Preset } from '@/lib/serverComm';
import { Plus, Pencil, Trash2, Check } from 'lucide-react';

interface PresetSelectorProps {
  selectedPresetId?: string | null;
  onPresetSelect: (preset: Preset | null) => void;
  getCurrentConfiguration: () => any;
  onConfigurationChange?: (configuration: any) => void;
  presets?: Preset[];
  loading?: boolean;
  onPresetsChange?: () => Promise<void>;
}

export function PresetSelectorCardGrid({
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
      year: 'numeric',
    });
  };

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Presets</h3>
          <Button onClick={handleAddPreset} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Preset
          </Button>
        </div>

        {loadingProp ? (
          <div className="text-sm text-muted-foreground">Loading presets...</div>
        ) : presetsProp.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-8">
            No presets yet. Create your first preset to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {presetsProp.map((preset) => {
              const isSelected = preset.id === selectedPresetId;
              return (
                <Card
                  key={preset.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    isSelected
                      ? 'ring-2 ring-primary border-primary'
                      : 'hover:border-primary/50'
                  }`}
                  onClick={() => handlePresetSelect(preset)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        {preset.name}
                        {isSelected && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </CardTitle>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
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
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="text-xs text-muted-foreground">
                      <div>Updated: {formatDate(preset.updated_at)}</div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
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

