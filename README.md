# Taskflow - Task Manager App

A clean, modern task management application built with vanilla HTML, CSS, and JavaScript. No frameworks, no build tools — just open `index.html` and start organizing your life.

## Features

- **Full CRUD** — Create, read, update, and delete tasks
- **Inline Editing** — Click the edit button to modify tasks in place
- **Categories** — Work, Personal, School, Health, Other (color-coded badges)
- **Priority Levels** — High (red), Medium (yellow), Low (green) visual indicators
- **Due Dates** — Set deadlines with automatic overdue highlighting
- **Search** — Instantly filter tasks by title or description
- **Filters** — Filter by category, priority, or completion status
- **Sorting** — Sort by creation date, due date, or priority
- **Statistics Dashboard** — See totals, completed, pending, and overdue at a glance
- **Drag & Drop** — Reorder tasks by dragging
- **Dark Mode** — Toggle between light and dark themes (respects system preference)
- **Persistent Storage** — All data saved to localStorage
- **Responsive** — Works on desktop, tablet, and mobile
- **Animations** — Smooth transitions for adding and removing tasks
- **Delete Confirmation** — Modal prompt before deleting any task
- **Empty State** — Friendly message when no tasks exist

## How to Use

1. Click **New Task** to open the task form
2. Fill in the title (required), description, category, priority, and due date
3. Click **Add Task** to create it
4. Use the **checkbox** to mark tasks complete
5. Click the **pencil icon** to edit a task inline
6. Click the **trash icon** to delete (with confirmation)
7. Use the **search bar** and **filter dropdowns** to find specific tasks
8. **Drag and drop** tasks to reorder them
9. Toggle **dark mode** with the sun/moon button in the top right

## Technologies

- **HTML5** — Semantic markup
- **CSS3** — Custom properties, Flexbox, Grid, animations
- **JavaScript (ES6+)** — Modules pattern, localStorage API, Drag & Drop API
- **Google Fonts** — Inter (body), Outfit (headings)

No dependencies. No build step. No framework.

## Run Locally

```bash
git clone https://github.com/YOUR_USERNAME/task-manager-app.git
cd task-manager-app
open index.html
```

Or simply double-click `index.html` in your file manager. You can also use any local server:

```bash
# Python
python3 -m http.server 8000

# Node.js (npx)
npx serve .
```

Then open `http://localhost:8000` in your browser.

## Project Structure

```
task-manager-app/
├── index.html      # App markup and structure
├── style.css       # All styles, themes, and responsive design
├── app.js          # Application logic, CRUD, drag & drop
├── .gitignore      # Git ignore rules
└── README.md       # This file
```

## License

MIT License. See [LICENSE](LICENSE) for details.
