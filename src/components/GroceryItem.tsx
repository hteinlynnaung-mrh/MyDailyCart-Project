import React, { useState } from 'react';
import { Check, Trash2, Edit2, X, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GroceryItem as GroceryItemType } from '../types';

interface GroceryItemProps {
  item: GroceryItemType;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, name: string, note?: string) => void;
}

export const GroceryItem: React.FC<GroceryItemProps> = ({ item, onToggle, onDelete, onEdit }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(item.name);
  const [editNote, setEditNote] = useState(item.note || '');

  const handleSave = () => {
    if (!editName.trim()) return;
    onEdit(item.id, editName.trim(), editNote.trim() || undefined);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditName(item.name);
    setEditNote(item.note || '');
    setIsEditing(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`group relative flex flex-col p-4 rounded-2xl border transition-all ${
        item.completed 
          ? 'bg-zinc-50 border-zinc-100' 
          : 'bg-white border-zinc-200 shadow-sm hover:border-violet-200'
      }`}
    >
      {isEditing ? (
        <div className="space-y-3">
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 text-sm"
            autoFocus
          />
          <textarea
            value={editNote}
            onChange={(e) => setEditNote(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 text-xs h-16 resize-none"
            placeholder="Note..."
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={handleCancel}
              className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg transition-colors"
            >
              <X size={18} />
            </button>
            <button
              onClick={handleSave}
              className="p-2 bg-violet-600 text-white hover:bg-violet-700 rounded-lg transition-colors"
            >
              <Save size={18} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <button
            onClick={() => onToggle(item.id)}
            className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
              item.completed
                ? 'bg-violet-500 border-violet-500 text-white'
                : 'border-zinc-300 hover:border-violet-500'
            }`}
          >
            {item.completed && <Check size={14} strokeWidth={3} />}
          </button>

          <div className="flex-1 min-w-0">
            <h3
              className={`font-medium transition-all truncate ${
                item.completed ? 'text-zinc-400 line-through' : 'text-zinc-900'
              }`}
            >
              {item.name}
            </h3>
            {item.note && (
              <p
                className={`text-sm mt-0.5 line-clamp-2 ${
                  item.completed ? 'text-zinc-300' : 'text-zinc-500'
                }`}
              >
                {item.note}
              </p>
            )}
          </div>

          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => setIsEditing(true)}
              className="p-2 text-zinc-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors"
              title="Edit"
            >
              <Edit2 size={16} />
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
};
