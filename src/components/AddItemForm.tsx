import React, { useState } from 'react';
import { Plus, StickyNote } from 'lucide-react';

interface AddItemFormProps {
  onAdd: (name: string, note?: string) => void;
}

export const AddItemForm: React.FC<AddItemFormProps> = ({ onAdd }) => {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), note.trim() || undefined);
    setName('');
    setNote('');
    setShowNote(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Add an item..."
            className="w-full px-4 py-3 rounded-xl bg-white border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all shadow-sm"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowNote(!showNote)}
            className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors ${
              showNote || note ? 'text-violet-600 bg-violet-50' : 'text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100'
            }`}
            title="Add a note"
          >
            <StickyNote size={18} />
          </button>
        </div>
        <button
          type="submit"
          disabled={!name.trim()}
          className="px-4 py-3 bg-violet-600 text-white rounded-xl hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center"
        >
          <Plus size={24} />
        </button>
      </div>

      {showNote && (
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note (brand, quantity, etc.)..."
          className="w-full px-4 py-3 rounded-xl bg-white border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all shadow-sm text-sm resize-none h-20"
        />
      )}
    </form>
  );
};
