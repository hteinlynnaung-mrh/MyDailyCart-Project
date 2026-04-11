export interface GroceryItem {
  id: string;
  name: string;
  note?: string;
  completed: boolean;
  createdAt: number;
  user_id?: string;
}

export type FilterType = 'all' | 'active' | 'completed';
