// src/api.ts
import { Task } from 'shared-utils';

const API_URL = 'http://localhost:3001';

export const updateTaskOnServer = async (task: Task): Promise<Task> => {
  const response = await fetch(`${API_URL}/boards/${task.boardId}/tasks/${task.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(task),
  });

  if (!response.ok) {
    throw new Error('Failed to update task');
  }

  return response.json();
};