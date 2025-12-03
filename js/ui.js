export class UI {
    constructor(store) {
        this.store = store;
        this.currentNoteId = null;
        this.currentFilter = 'all';
        this.currentFolderId = null;

        // DOM Elements
        this.elements = {
            folderList: document.getElementById('folder-list'),
            notesContainer: document.getElementById('notes-container'),
            editorArea: document.getElementById('editor-area'),
            titleInput: document.getElementById('note-title'),
            markdownInput: document.getElementById('markdown-input'),
            previewOutput: document.getElementById('preview-output'),
            lastEdited: document.getElementById('last-edited'),
            favoriteBtn: document.getElementById('favorite-btn'),
            themeToggle: document.getElementById('theme-toggle'),
            createNoteBtn: document.getElementById('create-note-btn'),
            togglePreviewBtn: document.getElementById('toggle-preview-btn'),
            searchInput: document.getElementById('search-input'),
            sidebar: document.getElementById('sidebar'),
            toggleSidebarBtn: document.getElementById('toggle-sidebar'),
            addFolderBtn: document.getElementById('add-folder-btn'),
            exportBtn: document.getElementById('export-btn'),
            currentViewTitle: document.getElementById('current-view-title')
        };

        this.init();
    }

    init() {
        this.setupMarkdown();
        this.setupEventListeners();
        this.renderSidebar();
        this.renderNoteList();
        this.applyTheme(this.store.getSettings().theme);

        // Load first note if exists
        const notes = this.store.getNotes();
        if (notes.length > 0) {
            this.loadNote(notes[0].id);
        } else {
            this.elements.editorArea.style.visibility = 'hidden';
        }
    }

    setupMarkdown() {
        // Configure Marked
        marked.setOptions({
            highlight: function (code, lang) {
                const language = hljs.getLanguage(lang) ? lang : 'plaintext';
                return hljs.highlight(code, { language }).value;
            },
            langPrefix: 'hljs language-',
            breaks: true,
            gfm: true
        });
    }

    setupEventListeners() {
        // Note List Selection
        this.elements.notesContainer.addEventListener('click', (e) => {
            const noteItem = e.target.closest('.note-item');
            if (noteItem) {
                this.loadNote(noteItem.dataset.id);
            }
        });

        // Editor Input
        this.elements.titleInput.addEventListener('input', (e) => {
            if (this.currentNoteId) {
                this.store.updateNote(this.currentNoteId, { title: e.target.value });
                this.renderNoteList(); // Update list title
            }
        });

        this.elements.markdownInput.addEventListener('input', (e) => {
            if (this.currentNoteId) {
                this.store.updateNote(this.currentNoteId, { content: e.target.value });
                this.renderPreview(e.target.value);
                this.updateLastEdited();
            }
        });

        // Create Note
        this.elements.createNoteBtn.addEventListener('click', () => {
            const newNote = this.store.createNote(this.currentFolderId || 'default');
            this.currentFilter = 'all'; // Reset filter to show new note
            this.renderNoteList();
            this.loadNote(newNote.id);
        });

        // Sidebar Navigation
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.folder-item').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');

                this.currentFilter = e.currentTarget.dataset.filter;
                this.currentFolderId = null;
                this.updateViewTitle();
                this.renderNoteList();
            });
        });

        // Add Folder
        this.elements.addFolderBtn.addEventListener('click', () => {
            const name = prompt('Folder Name:');
            if (name) {
                this.store.createFolder(name);
                this.renderSidebar();
            }
        });

        // Toggle Sidebar
        this.elements.toggleSidebarBtn.addEventListener('click', () => {
            this.elements.sidebar.classList.toggle('collapsed');
            if (this.elements.sidebar.classList.contains('collapsed')) {
                this.elements.sidebar.style.width = '0';
                this.elements.sidebar.style.padding = '0';
                this.elements.sidebar.style.overflow = 'hidden';
            } else {
                this.elements.sidebar.style.width = 'var(--sidebar-width)';
                this.elements.sidebar.style.padding = '1rem';
            }
        });

        // Search
        this.elements.searchInput.addEventListener('input', (e) => {
            this.renderNoteList(e.target.value);
        });

        // Favorite Toggle
        this.elements.favoriteBtn.addEventListener('click', () => {
            if (this.currentNoteId) {
                const note = this.store.getNote(this.currentNoteId);
                const isFav = !note.isFavorite;
                this.store.updateNote(this.currentNoteId, { isFavorite: isFav });
                this.updateFavoriteBtn(isFav);
                if (this.currentFilter === 'favorites') this.renderNoteList();
            }
        });

        // Theme Toggle
        this.elements.themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            this.applyTheme(newTheme);
            this.store.updateSettings({ theme: newTheme });
        });

        // Toggle Preview
        this.elements.togglePreviewBtn.addEventListener('click', () => {
            this.elements.previewOutput.parentElement.classList.toggle('preview-hidden');
        });

        // Export Dropdown
        document.querySelectorAll('#export-dropdown a').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const type = e.target.dataset.type;
                this.exportCurrentNote(type);
            });
        });
    }

    renderSidebar() {
        // Folders
        const folders = this.store.getFolders();
        this.elements.folderList.innerHTML = folders.map(folder => `
            <div class="folder-item ${this.currentFolderId === folder.id ? 'active' : ''}" data-id="${folder.id}">
                <i class="fa-regular fa-folder"></i> ${folder.name}
            </div>
        `).join('');

        // Folder click events
        this.elements.folderList.querySelectorAll('.folder-item').forEach(item => {
            item.addEventListener('click', (e) => {
                document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.folder-item').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');

                this.currentFolderId = e.currentTarget.dataset.id;
                this.currentFilter = 'folder';
                this.updateViewTitle(e.currentTarget.innerText.trim());
                this.renderNoteList();
            });
        });

        // Tags
        const tags = this.store.getTags();
        const tagList = document.getElementById('tag-list');
        if (tagList) {
            tagList.innerHTML = tags.map(tag => `
                <div class="folder-item" data-tag="${tag}">
                    <i class="fa-solid fa-hashtag"></i> ${tag}
                </div>
            `).join('');

            tagList.querySelectorAll('.folder-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
                    document.querySelectorAll('.folder-item').forEach(b => b.classList.remove('active'));
                    e.currentTarget.classList.add('active');

                    const tag = e.currentTarget.dataset.tag;
                    this.currentFilter = `tag:${tag}`;
                    this.currentFolderId = null;
                    this.updateViewTitle(`#${tag}`);
                    this.renderNoteList();
                });
            });
        }
    }

    renderNoteList(searchQuery = '') {
        let notes = this.store.getNotes(this.currentFilter, this.currentFolderId);

        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            notes = notes.filter(n =>
                (n.title && n.title.toLowerCase().includes(q)) ||
                (n.content && n.content.toLowerCase().includes(q))
            );
        }

        this.elements.notesContainer.innerHTML = notes.map(note => `
            <div class="note-item ${this.currentNoteId === note.id ? 'active' : ''}" data-id="${note.id}">
                <div class="note-item-title">${note.title || 'Untitled Note'}</div>
                <div class="note-item-preview">${note.content.substring(0, 50).replace(/[#*`]/g, '') || 'No content'}...</div>
                <div class="note-item-meta">
                    <span>${new Date(note.updatedAt).toLocaleDateString()}</span>
                    ${note.isFavorite ? '<i class="fa-solid fa-star"></i>' : ''}
                </div>
            </div>
        `).join('');
    }

    loadNote(id) {
        const note = this.store.getNote(id);
        if (!note) return;

        this.currentNoteId = id;
        this.elements.editorArea.style.visibility = 'visible';

        this.elements.titleInput.value = note.title;
        this.elements.markdownInput.value = note.content;

        this.updateFavoriteBtn(note.isFavorite);
        this.updateLastEdited(note.updatedAt);
        this.renderPreview(note.content);

        // Highlight active note in list
        document.querySelectorAll('.note-item').forEach(el => el.classList.remove('active'));
        const activeItem = document.querySelector(`.note-item[data-id="${id}"]`);
        if (activeItem) activeItem.classList.add('active');
    }

    renderPreview(markdown) {
        // Sanitize and render
        const rawHtml = marked.parse(markdown);
        const cleanHtml = DOMPurify.sanitize(rawHtml);
        this.elements.previewOutput.innerHTML = cleanHtml;

        // Render Math (KaTeX)
        renderMathInElement(this.elements.previewOutput, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false }
            ]
        });
    }

    updateFavoriteBtn(isFav) {
        const icon = this.elements.favoriteBtn.querySelector('i');
        if (isFav) {
            icon.classList.remove('fa-regular');
            icon.classList.add('fa-solid');
            this.elements.favoriteBtn.classList.add('active');
        } else {
            icon.classList.remove('fa-solid');
            icon.classList.add('fa-regular');
            this.elements.favoriteBtn.classList.remove('active');
        }
    }

    updateLastEdited(timestamp = Date.now()) {
        this.elements.lastEdited.textContent = `Edited ${new Date(timestamp).toLocaleTimeString()}`;
    }

    updateViewTitle(title) {
        if (title) {
            this.elements.currentViewTitle.textContent = title;
        } else {
            switch (this.currentFilter) {
                case 'all': this.elements.currentViewTitle.textContent = 'All Notes'; break;
                case 'favorites': this.elements.currentViewTitle.textContent = 'Favorites'; break;
                case 'trash': this.elements.currentViewTitle.textContent = 'Trash'; break;
            }
        }
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const icon = this.elements.themeToggle.querySelector('i');
        if (theme === 'dark') {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
    }

    exportCurrentNote(type) {
        const note = this.store.getNote(this.currentNoteId);
        if (!note) return;

        const filename = `${note.title || 'untitled'}`;

        if (type === 'pdf') {
            const element = document.createElement('div');
            element.innerHTML = marked.parse(note.content);
            element.style.padding = '20px';

            const opt = {
                margin: 1,
                filename: `${filename}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
            };

            html2pdf().set(opt).from(element).save();
        } else if (type === 'html') {
            const htmlContent = `
<!DOCTYPE html>
<html>
<head>
<title>${note.title}</title>
<style>body{font-family:sans-serif;max-width:800px;margin:2rem auto;padding:1rem;line-height:1.6;}</style>
</head>
<body>
${marked.parse(note.content)}
</body>
</html>`;
            this.downloadFile(`${filename}.html`, htmlContent, 'text/html');
        } else if (type === 'md') {
            this.downloadFile(`${filename}.md`, note.content, 'text/markdown');
        }
    }

    downloadFile(filename, content, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}
