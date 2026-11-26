/**
 * Project Starter Templates for VibeCoding / Mosaicoder
 */
import { saveFileToPath } from './fileSystem.js';

export const PROJECT_TEMPLATES = [
  {
    id: 'empty',
    nameKey: 'services.projectTemplates.empty.name',
    badgeKey: 'services.projectTemplates.empty.badge',
    descriptionKey: 'services.projectTemplates.empty.description',
    name: 'Leeres Projekt',
    description: 'Sauberer Start ohne vorgegebenen Code. Erstellt nur eine README.md.',
    icon: 'FolderPlus',
    badge: 'Minimal',
    primaryFile: 'README.md',
    getFiles: (name) => ({
      'README.md': `# ${name}\n\nWillkommen in deinem neuen Projekt! Erstelle Dateien über die Seitenleiste oder lass die KI deinen Code schreiben.\n`
    })
  },
  {
    id: 'webapp',
    nameKey: 'services.projectTemplates.webapp.name',
    badgeKey: 'services.projectTemplates.webapp.badge',
    descriptionKey: 'services.projectTemplates.webapp.description',
    name: 'Web App (HTML / CSS / JS)',
    description: 'Klassisches Frontend mit index.html, style.css und app.js.',
    icon: 'Globe',
    badge: 'Empfohlen',
    primaryFile: 'index.html',
    getFiles: (name) => ({
      'index.html': `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <h1>🚀 Willkommen bei ${name}</h1>
    <p>Deine moderne Webanwendung ist bereit zur Entwicklung.</p>
    <button id="counterBtn" type="button">Klick mich: <span id="count">0</span></button>
  </div>
  <script src="app.js"></script>
</body>
</html>
`,
      'style.css': `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: linear-gradient(135deg, #0d0e14, #181a24);
  color: #f3f4f6;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

.container {
  text-align: center;
  padding: 2.5rem 3rem;
  background: rgba(30, 32, 48, 0.7);
  backdrop-filter: blur(12px);
  border-radius: 1rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.08);
  max-width: 480px;
}

h1 {
  font-size: 1.75rem;
  margin-bottom: 0.75rem;
  background: linear-gradient(to right, #a855f7, #ec4899);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

p {
  color: #9ca3af;
  margin-bottom: 1.75rem;
  font-size: 0.95rem;
}

button {
  background: linear-gradient(135deg, #9333ea, #6366f1);
  color: #fff;
  border: none;
  padding: 0.75rem 1.75rem;
  font-size: 1rem;
  font-weight: 600;
  border-radius: 0.5rem;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(147, 51, 234, 0.35);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.5);
}

button:active {
  transform: translateY(0);
}
`,
      'app.js': `// Interaktive Logik für ${name}
let counter = 0;
const btn = document.getElementById('counterBtn');
const countSpan = document.getElementById('count');

if (btn && countSpan) {
  btn.addEventListener('click', () => {
    counter++;
    countSpan.textContent = counter;
  });
}
`,
      'README.md': `# ${name}

Moderne Webanwendung mit HTML, CSS und modernem JavaScript.

## Struktur
- \`index.html\` - Hauptstruktur
- \`style.css\` - Stylesheet
- \`app.js\` - Interaktive Logik
`
    })
  },
  {
    id: 'react',
    nameKey: 'services.projectTemplates.react.name',
    badgeKey: 'services.projectTemplates.react.badge',
    descriptionKey: 'services.projectTemplates.react.description',
    name: 'React + Vite',
    description: 'Moderne React 18 Anwendung mit Vite und JSX Komponenten.',
    icon: 'Code2',
    badge: 'Beliebt',
    primaryFile: 'src/App.jsx',
    getFiles: (name) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      return {
        'package.json': JSON.stringify(
          {
            name: slug,
            private: true,
            version: '0.1.0',
            type: 'module',
            scripts: {
              dev: 'vite',
              build: 'vite build',
              preview: 'vite preview'
            },
            dependencies: {
              react: '^18.3.1',
              'react-dom': '^18.3.1',
              'lucide-react': '^0.468.0'
            },
            devDependencies: {
              '@vitejs/plugin-react': '^4.3.4',
              vite: '^6.0.0'
            }
          },
          null,
          2
        ),
        'index.html': `<!DOCTYPE html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`,
        'vite.config.js': `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()]
});
`,
        'src/main.jsx': `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`,
        'src/App.jsx': `import React, { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="card">
      <h1>⚛️ ${name}</h1>
      <p>Schnellstart mit React und Vite.</p>
      <button onClick={() => setCount(c => c + 1)}>
        Klicks: {count}
      </button>
    </div>
  );
}
`,
        'src/index.css': `body {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  background: #0f111a;
  color: #fff;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

.card {
  text-align: center;
  padding: 2.5rem;
  background: #171926;
  border-radius: 1rem;
  border: 1px solid #282c40;
}

button {
  background: #7c3aed;
  color: white;
  border: none;
  padding: 0.6rem 1.4rem;
  border-radius: 0.5rem;
  font-size: 1rem;
  cursor: pointer;
  margin-top: 1rem;
}
`,
        'README.md': `# ${name}

React + Vite Starter Projekt.

## Ausführen
\`\`\`bash
npm install
npm run dev
\`\`\`
`
      };
    }
  },
  {
    id: 'python',
    nameKey: 'services.projectTemplates.python.name',
    badgeKey: 'services.projectTemplates.python.badge',
    descriptionKey: 'services.projectTemplates.python.description',
    name: 'Python Starter',
    description: 'Python Script mit main.py und requirements.txt.',
    icon: 'Terminal',
    badge: 'Python',
    primaryFile: 'main.py',
    getFiles: (name) => ({
      'main.py': `#!/usr/bin/env python3
"""
${name} - Hauptprogramm
"""

def main():
    print("Willkommen bei ${name}!")
    # Füge hier deine Logik ein

if __name__ == "__main__":
    main()
`,
      'requirements.txt': `# Projektabhängigkeiten für ${name}
# z.B.:
# requests>=2.31.0
`,
      'README.md': `# ${name}

Python Anwendung.

## Ausführen
\`\`\`bash
python main.py
\`\`\`
`
    })
  },
  {
    id: 'nodejs',
    nameKey: 'services.projectTemplates.nodejs.name',
    badgeKey: 'services.projectTemplates.nodejs.badge',
    descriptionKey: 'services.projectTemplates.nodejs.description',
    name: 'Node.js / API',
    description: 'Node.js Server mit nativem HTTP Modul und package.json.',
    icon: 'Server',
    badge: 'Backend',
    primaryFile: 'server.js',
    getFiles: (name) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      return {
        'package.json': JSON.stringify(
          {
            name: slug,
            version: '1.0.0',
            main: 'server.js',
            type: 'module',
            scripts: {
              start: 'node server.js'
            }
          },
          null,
          2
        ),
        'server.js': `import http from 'http';

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({
    status: 'ok',
    project: '${name}',
    message: 'Server läuft erfolgreich!'
  }));
});

server.listen(PORT, () => {
  console.log(\`Server für ${name} läuft auf http://localhost:\${PORT}\`);
});
`,
        'README.md': `# ${name}

Node.js Backend Server.

## Starten
\`\`\`bash
node server.js
\`\`\`
`
      };
    }
  },
  {
    id: 'notes',
    nameKey: 'services.projectTemplates.notes.name',
    badgeKey: 'services.projectTemplates.notes.badge',
    descriptionKey: 'services.projectTemplates.notes.description',
    name: 'Notizen & Doku',
    description: 'Markdown Dokumentation mit Notizen und Aufgabenliste.',
    icon: 'FileText',
    badge: 'Docs',
    primaryFile: 'notes.md',
    getFiles: (name) => ({
      'notes.md': `# 📝 Notizen & Aufgaben: ${name}

## Offene Aufgaben
- [ ] Zielsetzung definieren
- [ ] Architektur skizzieren
- [ ] Erste Schritte umsetzen

## Wichtige Links & Notizen
- Projektstart: ${new Date().toLocaleDateString('de-DE')}
`,
      'README.md': `# ${name}

Dokumentations- und Notizsammlung.
`
    })
  }
];

/**
 * Scaffolds project files in the given directory handle.
 * @param {FileSystemDirectoryHandle} dirHandle
 * @param {string} projectName
 * @param {string} templateId
 * @returns {Promise<string>} The relative path of the primary file to open
 */
export async function scaffoldProject(dirHandle, projectName, templateId = 'webapp') {
  const template = PROJECT_TEMPLATES.find(t => t.id === templateId) || PROJECT_TEMPLATES[0];
  const files = template.getFiles(projectName);

  for (const [relativePath, content] of Object.entries(files)) {
    await saveFileToPath(dirHandle, relativePath, content);
  }

  return template.primaryFile;
}
