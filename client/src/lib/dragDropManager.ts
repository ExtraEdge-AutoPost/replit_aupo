// Singleton pattern to prevent multiple HTML5 backend initializations
class DragDropManager {
  private static instance: DragDropManager;
  private initialized = false;
  private activeDropZones = new Set<string>();

  static getInstance(): DragDropManager {
    if (!DragDropManager.instance) {
      DragDropManager.instance = new DragDropManager();
    }
    return DragDropManager.instance;
  }

  registerDropZone(id: string): boolean {
    if (this.activeDropZones.has(id)) {
      return false; // Already registered
    }
    this.activeDropZones.add(id);
    return true;
  }

  unregisterDropZone(id: string): void {
    this.activeDropZones.delete(id);
  }

  canInitialize(): boolean {
    return !this.initialized;
  }

  markInitialized(): void {
    this.initialized = true;
  }

  reset(): void {
    this.initialized = false;
    this.activeDropZones.clear();
  }
}

export const dragDropManager = DragDropManager.getInstance();