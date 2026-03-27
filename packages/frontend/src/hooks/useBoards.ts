import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Board, Task } from 'shared-utils';

const API_URL = 'http://localhost:3001';

const fetchBoards = async (): Promise<Board[]> => {
  const response = await fetch(`${API_URL}/boards`);
  if (!response.ok) {
    throw new Error('Network response was not ok');
  }
  return response.json();
};

const fetchTasks = async (): Promise<Task[]> => {
  const response = await fetch(`${API_URL}/tasks`);
  if (!response.ok) {
    throw new Error('Network response was not ok');
  }
  return response.json();
};

export const useBoardsAndTasks = () => {
  const boardsQuery = useQuery({
    queryKey: ['boards'],
    queryFn: fetchBoards,
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks'],
    queryFn: fetchTasks,
  });

  return {
    boards: boardsQuery.data,
    tasks: tasksQuery.data,
    isLoading: boardsQuery.isLoading || tasksQuery.isLoading,
    error: boardsQuery.error || tasksQuery.error,
  };
};

export const useUpdateTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (task: Task) => {
      const response = await fetch(`${API_URL}/tasks/${task.id}`, {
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
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
};