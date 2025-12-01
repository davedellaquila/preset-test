import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SavePresetDialog } from '@/components/save-preset-dialog';
import { DeletePresetDialog } from '@/components/delete-preset-dialog';
import { api, type Preset } from '@/lib/serverComm';
import { Plus, Pencil, Trash2, Check, X, CheckCircle2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface PresetSelectorProps {
  selectedPresetId?: string | null;
  onPresetSelect: (preset: Preset | null) => void;
  getCurrentConfiguration: () => any;
  onConfigurationChange?: (configuration: any) => void;
  presets?: Preset[];
  loading?: boolean;
  onPresetsChange?: () => Promise<void>;
}

export function PresetSelectorInlineEdit({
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
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineEditName, setInlineEditName] = useState('');
  const [inlineSaving, setInlineSaving] = useState(false);

  const selectedPreset = presetsProp.find((p) => p.id === selectedPresetId);

  const handleAddPreset = () => {
    setEditingPreset(null);
    setSaveDialogOpen(true);
  };

  const handleStartInlineEdit = (preset: Preset, e: React.MouseEvent) => {
    e.stopPropagation();
    setInlineEditingId(preset.id);
    setInlineEditName(preset.name);
  };

  const handleCancelInlineEdit = () => {
    setInlineEditingId(null);
    setInlineEditName('');
  };

  const handleSaveInlineEdit = async (preset: Preset) => {
    if (!inlineEditName.trim()) {
      return;
    }

    // Check for duplicate name (excluding the current preset)
    const isDuplicate = presetsProp.some(
      (p) => p.id !== preset.id && p.name.toLowerCase() === inlineEditName.trim().toLowerCase()
    );

    if (isDuplicate) {
      // Could show an error message here, but for simplicity just return
      return;
    }

    setInlineSaving(true);
    try {
      const configuration = getCurrentConfiguration();
      await api.updatePreset(preset.id, inlineEditName.trim(), configuration, true);
      
      if (onPresetsChange) {
        await onPresetsChange();
      }
      
      setInlineEditingId(null);
      setInlineEditName('');
    } catch (error) {
      console.error('Error updating preset:', error);
    } finally {
      setInlineSaving(false);
    }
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
    if (inlineEditingId === preset.id) {
      // Don't select if we're editing this preset
      return;
    }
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
          <div className="border rounded-lg divide-y">
            {presetsProp.map((preset, index) => {
              const isSelected = preset.id === selectedPresetId;
              const isEditing = inlineEditingId === preset.id;

              return (
                <div key={preset.id}>
                  <div
                    className={`flex items-center justify-between p-4 transition-colors ${
                      isSelected && !isEditing ? 'bg-accent' : 'hover:bg-accent/50'
                    } ${isEditing ? '' : 'cursor-pointer'}`}
                    onClick={() => !isEditing && handlePresetSelect(preset)}
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1">
                        <Input
                          value={inlineEditName}
                          onChange={(e) => setInlineEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !inlineSaving && inlineEditName.trim()) {
                              handleSaveInlineEdit(preset);
                            } else if (e.key === 'Escape') {
                              handleCancelInlineEdit();
                            }
                          }}
                          className="flex-1"
                          autoFocus
                          disabled={inlineSaving}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSaveInlineEdit(preset);
                          }}
                          disabled={inlineSaving || !inlineEditName.trim()}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCancelInlineEdit();
                          }}
                          disabled={inlineSaving}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm">{preset.name}</div>
                            <div className="text-xs text-muted-foreground">
                              Updated {formatDate(preset.updated_at)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 ml-4" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => handleStartInlineEdit(preset, e)}
                            title="Edit inline"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={(e) => handleDeletePreset(preset, e)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                  {index < presetsProp.length - 1 && <Separator />}
                </div>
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

