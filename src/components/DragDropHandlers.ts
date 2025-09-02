// Drag and drop utility functions for the trading table

export const onDragStart = (
  column: string,
  event: React.DragEvent,
  columnOrder: string[],
  setDragStartIndex: (index: number | null) => void,
  setIsDragging: (isDragging: boolean) => void
) => {
  if (column === 'checkbox' || column === 'date') {
    event.preventDefault();
    return;
  }

  const target = event.target as HTMLElement;
  const grip = target.closest('.drag-handle');
  if (!grip) {
    event.preventDefault();
    return;
  }

  setDragStartIndex(columnOrder.indexOf(column));
  setIsDragging(true);
  
  // Create custom drag image
  const dragElement = document.createElement('div');
  dragElement.textContent = column;
  dragElement.style.cssText = `
    position: absolute;
    top: -9999px;
    background: #2a2d3a;
    color: #fff;
    padding: 8px 12px;
    border-radius: 4px;
    border: 2px solid #00d4aa;
    font-size: 12px;
    font-family: inherit;
    box-shadow: 0 4px 12px rgba(0, 212, 170, 0.3);
  `;
  document.body.appendChild(dragElement);
  event.dataTransfer.setDragImage(dragElement, 0, 0);
  
  // Clean up drag element after a short delay
  setTimeout(() => {
    if (document.body.contains(dragElement)) {
      document.body.removeChild(dragElement);
    }
  }, 100);
};

export const onDragOver = (
  column: string,
  event: React.DragEvent,
  columnOrder: string[],
  dragStartIndex: number | null,
  setColumnOrder: (order: string[]) => void,
  setDragOverIndex: (index: number | null) => void
) => {
  event.preventDefault();
  
  if (column === 'checkbox' || column === 'date') {
    setDragOverIndex(null);
    return;
  }

  const overIndex = columnOrder.indexOf(column);
  setDragOverIndex(overIndex);

  // Perform immediate reordering during drag
  if (dragStartIndex !== null && overIndex !== -1 && dragStartIndex !== overIndex) {
    const newOrder = [...columnOrder];
    const [moved] = newOrder.splice(dragStartIndex, 1);
    newOrder.splice(overIndex, 0, moved);
    setColumnOrder(newOrder);
    
    // Update localStorage
    localStorage.setItem('columnOrder', JSON.stringify(newOrder));
  }
};

export const onDragLeave = (
  setDragOverIndex: (index: number | null) => void
) => {
  setDragOverIndex(null);
};

export const onDrop = (
  column: string,
  event: React.DragEvent,
  setDragOverIndex: (index: number | null) => void,
  setIsDragging: (isDragging: boolean) => void,
  setDragStartIndex: (index: number | null) => void
) => {
  event.preventDefault();
  setDragOverIndex(null);
  setIsDragging(false);
  setDragStartIndex(null);
};

export const onDragEnd = (
  setIsDragging: (isDragging: boolean) => void,
  setDragStartIndex: (index: number | null) => void,
  setDragOverIndex: (index: number | null) => void
) => {
  setIsDragging(false);
  setDragStartIndex(null);
  setDragOverIndex(null);
};