export class Store {
    constructor() {
        this.state = {
            notes: [],
            folders: [
                { id: 'default', name: 'General', parentId: null }
            ],
            tags: [],
            settings: {
                theme: 'light',
                sidebarCollapsed: false
            }
        };

        this.load();
    }

    load() {
        const data = localStorage.getItem('nebula-notes-data');
        if (data) {
            this.state = JSON.parse(data);
        }
    }

    save() {
        localStorage.setItem('nebula-notes-data', JSON.stringify(this.state));
    }

    // Notes
    getNotes(filter = 'all', folderId = null) {
        let notes = this.state.notes.filter(n => !n.isDeleted);

        if (filter === 'favorites') {
            notes = notes.filter(n => n.isFavorite);
        } else if (filter === 'trash') {
            return this.state.notes.filter(n => n.isDeleted);
        } else if (filter.startsWith('tag:')) {
            const tag = filter.split(':')[1];
            notes = notes.filter(n => n.tags && n.tags.includes(tag));
        }

        if (folderId) {
            notes = notes.filter(n => n.folderId === folderId);
        }

        return notes.sort((a, b) => b.updatedAt - a.updatedAt);
    }

    getNote(id) {
        return this.state.notes.find(n => n.id === id);
    }

    createNote(folderId = 'default') {
        const newNote = {
            id: crypto.randomUUID(),
            title: '',
            content: '',
            folderId: folderId,
            tags: [],
            isFavorite: false,
            isDeleted: false,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        this.state.notes.push(newNote);
        this.save();
        return newNote;
    }

    updateNote(id, updates) {
        const noteIndex = this.state.notes.findIndex(n => n.id === id);
        if (noteIndex > -1) {
            // Extract tags if content is updated
            if (updates.content) {
                const tags = [...new Set(updates.content.match(/#[a-zA-Z0-9_]+/g) || [])].map(t => t.substring(1));
                updates.tags = tags;

                // Update global tags
                tags.forEach(t => {
                    if (!this.state.tags.includes(t)) {
                        this.state.tags.push(t);
                    }
                });
            }

            this.state.notes[noteIndex] = {
                ...this.state.notes[noteIndex],
                ...updates,
                updatedAt: Date.now()
            };
            this.save();
            return this.state.notes[noteIndex];
        }
    }

    deleteNote(id) {
        const note = this.getNote(id);
        if (note) {
            if (note.isDeleted) {
                // Permanently delete
                this.state.notes = this.state.notes.filter(n => n.id !== id);
            } else {
                // Move to trash
                note.isDeleted = true;
                note.updatedAt = Date.now();
            }
            this.save();
        }
    }

    restoreNote(id) {
        const note = this.getNote(id);
        if (note) {
            note.isDeleted = false;
            note.updatedAt = Date.now();
            this.save();
        }
    }

    // Folders
    getFolders() {
        return this.state.folders;
    }

    createFolder(name) {
        const newFolder = {
            id: crypto.randomUUID(),
            name: name,
            parentId: null
        };
        this.state.folders.push(newFolder);
        this.save();
        return newFolder;
    }

    // Tags
    getTags() {
        return this.state.tags;
    }

    // Settings
    getSettings() {
        return this.state.settings;
    }

    updateSettings(updates) {
        this.state.settings = { ...this.state.settings, ...updates };
        this.save();
    }

    // Export/Import
    exportData() {
        return JSON.stringify(this.state);
    }

    importData(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            // Basic validation could go here
            this.state = data;
            this.save();
            return true;
        } catch (e) {
            console.error('Import failed', e);
            return false;
        }
    }
}
