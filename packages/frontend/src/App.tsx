import { useBoardsAndTasks, useUpdateTaskMutation } from './hooks/useBoards.ts';
import { Board, Task } from 'shared-utils';
import { DragDropContext, Droppable, Draggable, OnDragEndResponder } from '@hello-pangea/dnd';
import { useState, useEffect } from 'react';
import { isBiometricsSupported, authenticateBiometric, registerBiometric } from './services/biometricAuth.ts';
import './App.css';

function App() {
  const { boards, tasks, isLoading, error } = useBoardsAndTasks();
  const updateTaskMutation = useUpdateTaskMutation();
  const [biometricsReady, setBiometricsReady] = useState(false);
  
  useEffect(() => {
    setBiometricsReady(isBiometricsSupported());
  }, []);

  const handleRegister = async () => {
    const success = await registerBiometric();
    if (success) {
      alert('Biometric registration successful!');
    } else {
      alert('Biometric registration failed.');
    }
  };

  const handleLogin = async () => {
    const success = await authenticateBiometric();
    if (success) {
      alert('Biometric login successful!');
    } else {
      alert('Biometric login failed.');
    }
  };

  const onDragEnd: OnDragEndResponder = (result) => {
    const { source, destination } = result;

    if (!destination) {
      return;
    }

    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const taskId = result.draggableId;
    const task = tasks?.find((t) => t.id === taskId);
    if (!task) return;

    if (source.droppableId !== destination.droppableId) {
      const updatedTask: Task = {
        ...task,
        boardId: destination.droppableId,
        status: destination.droppableId === 'board-1' ? 'in-progress' : 'completed',
      };
      updateTaskMutation.mutate(updatedTask);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-slate-900 min-h-screen flex items-center justify-center">
        <h1 className="text-white text-3xl font-bold">Loading boards...</h1>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-900 min-h-screen flex items-center justify-center">
        <h1 className="text-red-500 text-3xl font-bold">Error: {error.message}</h1>
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="bg-slate-900 min-h-screen p-8">
        <h1 className="text-white text-5xl font-bold mb-8">Task Tracker Dashboard</h1>
        {biometricsReady && (
          <div className="mb-4">
            <button
              onClick={handleRegister}
              className="bg-blue-500 text-white px-4 py-2 rounded-md mr-4"
            >
              Register Biometrics
            </button>
            <button
              onClick={handleLogin}
              className="bg-green-500 text-white px-4 py-2 rounded-md"
            >
              Login with Biometrics
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {boards?.map((board: Board) => (
            <div key={board.id} className="bg-gray-800 rounded-lg shadow-lg p-6">
              <h2 className="text-white text-2xl font-semibold mb-4">{board.name}</h2>
              <Droppable droppableId={board.id}>
                {(provided) => (
                  <ul ref={provided.innerRef} {...provided.droppableProps}>
                    {tasks?.filter((task) => task.boardId === board.id).map((task: Task, index: number) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided) => (
                          <li
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="bg-gray-700 text-white rounded-md p-3 mb-2"
                          >
                            {task.title}
                          </li>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </ul>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </div>
    </DragDropContext>
  );
}

export default App;