import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

interface SavePresetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string, overwriteConfig: boolean) => Promise<void>;
  editingPreset?: { id: string; name: string } | null;
  existingNames?: string[];
}

export function SavePresetDialog({
  open,
  onOpenChange,
  onSave,
  editingPreset,
  existingNames = [],
}: SavePresetDialogProps) {
  const [name, setName] = useState('');
  const [overwriteConfig, setOverwriteConfig] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingPreset) {
        setName(editingPreset.name);
        setOverwriteConfig(true);
      } else {
        setName('');
        setOverwriteConfig(false);
      }
      setError('');
    }
  }, [open, editingPreset]);

  const handleNameChange = (value: string) => {
    setName(value);
    setError('');
    
    // Check for duplicate name (excluding the current preset if editing)
    if (value.trim().length > 0) {
      const trimmedName = value.trim();
      const isDuplicate = existingNames.some(
        (existingName) => existingName.toLowerCase() === trimmedName.toLowerCase() &&
        (!editingPreset || existingName !== editingPreset.name)
      );
      
      if (isDuplicate) {
        setError('That name already exists. Please enter a different name.');
      }
    }
  };

  const handleSave = async () => {
    if (name.trim().length === 0) {
      return;
    }

    if (error) {
      return;
    }

    setSaving(true);
    try {
      await onSave(name.trim(), overwriteConfig);
      onOpenChange(false);
      setName('');
      setError('');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save preset';
      if (errorMessage.includes('already exists')) {
        setError('That name already exists. Please enter a different name.');
      } else {
        setError(errorMessage);
      }
    } finally {
      setSaving(false);
    }
  };

  const isSaveDisabled = name.trim().length === 0 || error.length > 0 || saving;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save Preset as:</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {error && (
            <div className="text-sm text-destructive">{error}</div>
          )}
          <div className="space-y-2">
            <Label htmlFor="preset-name">Preset Name</Label>
            <Input
              id="preset-name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Enter preset name"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isSaveDisabled) {
                  handleSave();
                }
              }}
            />
            {name.trim().length === 0 && (
              <p className="text-xs text-muted-foreground">Disabled if name length = 0</p>
            )}
          </div>
          {editingPreset && (
            <div className="flex items-center space-x-2">
              <Checkbox
                id="overwrite-config"
                checked={overwriteConfig}
                onCheckedChange={(checked) => setOverwriteConfig(checked === true)}
              />
              <Label
                htmlFor="overwrite-config"
                className="text-sm font-normal cursor-pointer"
              >
                Overwrite existing settings with current configuration
              </Label>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaveDisabled}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

