import { useState, useEffect, useMemo } from 'react';
import { ShoppingBasket, Search, Trash2, Filter, CheckCircle2, ListTodo, LogOut, User, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GroceryItem as GroceryItemType, FilterType } from './types';
import { AddItemForm } from './components/AddItemForm';
import { GroceryItem } from './components/GroceryItem';
import { AccountSettings } from './components/AccountSettings';
import { supabase } from './lib/supabase';
import { Auth } from './components/Auth';
import { Session } from '@supabase/supabase-js';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<GroceryItemType[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Handle Authentication
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch items from Supabase
  const fetchItems = async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from('grocery_items')
      .select('*')
      .order('createdAt', { ascending: false });
    
    if (error) {
      console.error('Error fetching items:', error);
      if (error.code === '42P01') { // PostgreSQL undefined_table error
        setError('DATABASE_MISSING');
      } else {
        setError('Failed to fetch items. Please check your connection.');
      }
    } else {
      setItems(data || []);
      setError(null);
    }
  };

  useEffect(() => {
    if (session) {
      fetchItems();
      
      // Subscribe to real-time changes
      const channel = supabase
        .channel('grocery_changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'grocery_items' }, () => {
          fetchItems();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [session]);

  const addItem = async (name: string, note?: string) => {
    if (!session) return;
    setError(null);
    
    // Optimistic update
    const tempId = Math.random().toString(36).substring(7);
    const optimisticItem: GroceryItemType = {
      id: tempId,
      name,
      note,
      completed: false,
      createdAt: Date.now(),
      user_id: session.user.id,
    };
    setItems(prev => [optimisticItem, ...prev]);

    const { error, data } = await supabase
      .from('grocery_items')
      .insert([{ name, note, completed: false, createdAt: Date.now(), user_id: session.user.id }])
      .select();

    if (error) {
      console.error('Error adding item:', error);
      setItems(prev => prev.filter(i => i.id !== tempId)); // Rollback
      setError(`Error adding item: ${error.message}`);
    } else if (data) {
      // Replace optimistic item with real one
      setItems(prev => prev.map(i => i.id === tempId ? data[0] : i));
    }
  };

  const toggleItem = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    setError(null);

    // Optimistic update
    setItems(prev => prev.map(i => i.id === id ? { ...i, completed: !i.completed } : i));

    const { error } = await supabase
      .from('grocery_items')
      .update({ completed: !item.completed })
      .eq('id', id);
    
    if (error) {
      console.error('Error toggling item:', error);
      setItems(prev => prev.map(i => i.id === id ? { ...i, completed: item.completed } : i)); // Rollback
      setError(`Error updating item: ${error.message}`);
    }
  };

  const deleteItem = async (id: string) => {
    setError(null);
    const itemToDelete = items.find(i => i.id === id);
    if (!itemToDelete) return;

    // Optimistic update
    setItems(prev => prev.filter(i => i.id !== id));

    const { error } = await supabase
      .from('grocery_items')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Error deleting item:', error);
      setItems(prev => [itemToDelete, ...prev].sort((a, b) => b.createdAt - a.createdAt)); // Rollback
      setError(`Error deleting item: ${error.message}`);
    }
  };

  const editItem = async (id: string, name: string, note?: string) => {
    setError(null);
    const originalItem = items.find(i => i.id === id);
    if (!originalItem) return;

    // Optimistic update
    setItems(prev => prev.map(i => i.id === id ? { ...i, name, note } : i));

    const { error } = await supabase
      .from('grocery_items')
      .update({ name, note })
      .eq('id', id);
    
    if (error) {
      console.error('Error editing item:', error);
      setItems(prev => prev.map(i => i.id === id ? originalItem : i)); // Rollback
      setError(`Error editing item: ${error.message}`);
    }
  };

  const clearCompleted = async () => {
    setError(null);
    const completedItems = items.filter(i => i.completed);
    if (completedItems.length === 0) return;

    // Optimistic update
    setItems(prev => prev.filter(i => !i.completed));

    const { error } = await supabase
      .from('grocery_items')
      .delete()
      .eq('completed', true);
    
    if (error) {
      console.error('Error clearing completed:', error);
      setItems(prev => [...prev, ...completedItems].sort((a, b) => b.createdAt - a.createdAt)); // Rollback
      setError(`Error clearing items: ${error.message}`);
    }
  };

  const seedSampleData = async () => {
    if (!session) return;
    setError(null);
    const samples = [
      { name: 'Milk', note: '1 Gallon, Whole', completed: false, createdAt: Date.now(), user_id: session.user.id },
      { name: 'Eggs', note: '1 Dozen, Large', completed: false, createdAt: Date.now() - 1000, user_id: session.user.id },
      { name: 'Bread', note: 'Whole Wheat', completed: false, createdAt: Date.now() - 2000, user_id: session.user.id },
    ];

    const { error } = await supabase.from('grocery_items').insert(samples);
    if (error) {
      setError(`Error seeding data: ${error.message}`);
    }
  };

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        if (filter === 'active') return !item.completed;
        if (filter === 'completed') return item.completed;
        return true;
      })
      .filter((item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.note?.toLowerCase().includes(searchQuery.toLowerCase())
      );
  }, [items, filter, searchQuery]);

  const stats = {
    total: items.length,
    completed: items.filter((i) => i.completed).length,
    active: items.filter((i) => !i.completed).length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="w-10 h-10 border-4 border-emerald-600/20 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-purple-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b border-zinc-200 px-4 py-4 mb-6">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-violet-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-violet-600/20">
              <ShoppingBasket size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900 tracking-tight">MyDailyCart</h1>
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Family List</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-lg text-zinc-600 text-xs font-medium hover:bg-zinc-200 transition-colors"
            >
              <User size={14} />
              <span className="truncate max-w-[120px]">{session.user.user_metadata?.display_name || session.user.email}</span>
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="sm:hidden p-2 text-zinc-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors"
              title="Account Settings"
            >
              <User size={20} />
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 space-y-6">
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-6 rounded-2xl border ${
              error === 'DATABASE_MISSING' 
                ? 'bg-violet-50 border-violet-100 text-violet-900' 
                : 'bg-red-50 border-red-100 text-red-600'
            } flex flex-col gap-4 shadow-sm`}
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="flex-shrink-0 mt-0.5" size={20} />
              <div className="flex-1">
                <p className="font-bold text-lg">
                  {error === 'DATABASE_MISSING' ? 'Database Not Initialized' : 'Something went wrong'}
                </p>
                <p className="text-sm opacity-90 mt-1 leading-relaxed">
                  {error === 'DATABASE_MISSING' 
                    ? "Your database tables haven't been created yet. This is why you can't see or save items." 
                    : error}
                </p>
              </div>
            </div>

            {error === 'DATABASE_MISSING' && (
              <div className="bg-white/50 rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-violet-600">Quick Fix Steps:</p>
                <ol className="text-sm space-y-2 list-decimal list-inside opacity-80">
                  <li>Go to your Supabase Dashboard</li>
                  <li>Open the SQL Editor</li>
                  <li>Paste the SQL script from my latest message</li>
                  <li>Click "Run"</li>
                </ol>
                <button 
                  onClick={() => window.location.reload()}
                  className="w-full mt-2 py-2 bg-violet-600 text-white rounded-lg text-sm font-bold shadow-md shadow-violet-600/20 active:scale-95 transition-all"
                >
                  I've run the SQL - Refresh
                </button>
              </div>
            )}

            {error !== 'DATABASE_MISSING' && (
              <button 
                onClick={() => window.location.reload()}
                className="text-xs font-bold underline uppercase tracking-wider self-start"
              >
                Refresh App
              </button>
            )}
          </motion.div>
        )}

        {/* Add Item Section */}
        <section className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-sm">
          <AddItemForm onAdd={addItem} />
        </section>

        {/* Search and Filter */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 text-sm transition-all"
              />
            </div>
            <div className="flex bg-zinc-100 p-1 rounded-xl">
              {(['all', 'active', 'completed'] as FilterType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                    filter === f
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-700'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <div className="flex gap-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <ListTodo size={14} className="text-zinc-400" />
                <span>{stats.active} Active</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <CheckCircle2 size={14} className="text-violet-500" />
                <span>{stats.completed} Completed</span>
              </div>
            </div>
            
            {stats.completed > 0 && (
              <button
                onClick={clearCompleted}
                className="flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline uppercase tracking-wider"
              >
                Clear Completed
              </button>
            )}
          </div>
        </section>

        {/* List Section */}
        <section className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <GroceryItem
                  key={item.id}
                  item={item}
                  onToggle={toggleItem}
                  onDelete={deleteItem}
                  onEdit={editItem}
                />
              ))
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-20 text-center space-y-3"
              >
                <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto text-zinc-400">
                  <Filter size={32} />
                </div>
                <div className="space-y-1">
                  <p className="text-zinc-900 font-medium">No items found</p>
                  <p className="text-sm text-zinc-500">
                    {searchQuery 
                      ? "Try adjusting your search query" 
                      : items.length === 0 
                        ? "Start by adding something to your list"
                        : `No ${filter} items to show`}
                  </p>
                  {items.length === 0 && !searchQuery && (
                    <button
                      onClick={seedSampleData}
                      className="mt-4 px-4 py-2 bg-zinc-100 text-zinc-600 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-zinc-200 transition-colors"
                    >
                      Add Sample Items
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      <AnimatePresence>
        {showSettings && (
          <AccountSettings 
            session={session} 
            onClose={() => setShowSettings(false)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
