import { Store } from './store.js';
import { UI } from './ui.js';

document.addEventListener('DOMContentLoaded', () => {
    const store = new Store();
    const ui = new UI(store);

    // Global keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + S to save (prevent default browser save)
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            // Auto-save is already implemented on input, but we can show a toast here
            const saveIndicator = document.getElementById('last-edited');
            const originalText = saveIndicator.textContent;
            saveIndicator.textContent = 'Saved!';
            setTimeout(() => saveIndicator.textContent = originalText, 1000);
        }

        // Ctrl/Cmd + B for bold (in editor)
        if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
            // Simple implementation for textarea
            // A more robust one would use selection range
        }
    });
});
