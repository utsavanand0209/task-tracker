// src/types.ts

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'completed';
  assignedTo?: string; // User ID
  createdAt: string;
  updatedAt: string;
  boardId: string; // New: Link to the parent board
}

export interface Board {
  id: string;
  name: string;
}