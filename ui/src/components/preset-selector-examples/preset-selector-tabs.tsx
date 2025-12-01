import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SavePresetDialog } from '@/components/save-preset-dialog';
import { DeletePresetDialog } from '@/components/delete-preset-dialog';
import { api, type Preset } from '@/lib/serverComm';
import { Plus, Pencil, Trash2, MoreVertical } from 'lucide-react';

interface PresetSelectorProps {
  selectedPresetId?: string | null;
  onPresetSelect: (preset: Preset | null) => void;
  getCurrentConfiguration: () => any;
  onConfigurationChange?: (configuration: any) => void;
  presets?: Preset[];
  loading?: boolean;
  onPresetsChange?: () => Promise<void>;
}

export function PresetSelectorTabs({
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
          <Tabs
            value={selectedPresetId || ''}
            onValueChange={(value) => {
              const preset = presetsProp.find((p) => p.id === value);
              if (preset) {
                handlePresetSelect(preset);
              } else {
                onPresetSelect(null);
              }
            }}
            className="w-full"
          >
            <div className="overflow-x-auto">
              <TabsList className="inline-flex h-10 items-center justify-start rounded-md bg-muted p-1 text-muted-foreground w-full">
                {presetsProp.map((preset) => (
                  <TabsTrigger
                    key={preset.id}
                    value={preset.id}
                    className="relative group data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
                  >
                    <span className="pr-6">{preset.name}</span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onPointerDown={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
                        <DropdownMenuItem
                          onSelect={(e) => {
                            e.preventDefault();
                            setEditingPreset(preset);
                            setSaveDialogOpen(true);
                          }}
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={(e) => {
                            e.preventDefault();
                            setDeletingPreset(preset);
                            setDeleteDialogOpen(true);
                          }}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>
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

