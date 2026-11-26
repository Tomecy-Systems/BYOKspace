import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_TEMPLATES, scaffoldProject } from '../src/utils/projectTemplates.js';

describe('Project Starter Templates', () => {
  it('provides all expected templates with valid metadata', () => {
    const expectedIds = ['empty', 'webapp', 'react', 'python', 'nodejs', 'notes'];
    const actualIds = PROJECT_TEMPLATES.map(t => t.id);

    for (const expected of expectedIds) {
      assert.ok(actualIds.includes(expected), `Template "${expected}" should exist`);
    }

    for (const tmpl of PROJECT_TEMPLATES) {
      assert.ok(tmpl.id, 'Template must have an id');
      assert.ok(tmpl.name, 'Template must have a name');
      assert.ok(tmpl.description, 'Template must have a description');
      assert.ok(tmpl.primaryFile, 'Template must have a primaryFile');
      assert.strictEqual(typeof tmpl.getFiles, 'function', 'getFiles must be a function');

      const files = tmpl.getFiles('TestProject');
      assert.ok(typeof files === 'object' && files !== null, 'getFiles must return an object');
      assert.ok(Object.keys(files).length > 0, 'Template must provide at least one file');
      assert.ok(files[tmpl.primaryFile] !== undefined, `Primary file "${tmpl.primaryFile}" must be included in files`);
    }
  });

  it('scaffolds project files into a mock directory handle', async () => {
    const writtenFiles = new Map();

    function createMockDirHandle(path = '') {
      return {
        kind: 'directory',
        async getDirectoryHandle(name, { create = false } = {}) {
          const subPath = path ? `${path}/${name}` : name;
          return createMockDirHandle(subPath);
        },
        async getFileHandle(filename, { create = false } = {}) {
          const fullPath = path ? `${path}/${filename}` : filename;
          return {
            kind: 'file',
            name: filename,
            async createWritable() {
              let buffer = '';
              return {
                async write(chunk) {
                  buffer += chunk;
                },
                async close() {
                  writtenFiles.set(fullPath, buffer);
                }
              };
            }
          };
        }
      };
    }

    const mockRoot = createMockDirHandle();
    const primaryFile = await scaffoldProject(mockRoot, 'AwesomeApp', 'webapp');

    assert.strictEqual(primaryFile, 'index.html');
    assert.ok(writtenFiles.has('index.html'));
    assert.ok(writtenFiles.has('style.css'));
    assert.ok(writtenFiles.has('app.js'));
    assert.ok(writtenFiles.has('README.md'));

    const htmlContent = writtenFiles.get('index.html');
    assert.ok(htmlContent.includes('AwesomeApp'));
  });

  it('scaffolds nested files in react template correctly', async () => {
    const writtenFiles = new Map();

    function createMockDirHandle(path = '') {
      return {
        kind: 'directory',
        async getDirectoryHandle(name, { create = false } = {}) {
          const subPath = path ? `${path}/${name}` : name;
          return createMockDirHandle(subPath);
        },
        async getFileHandle(filename, { create = false } = {}) {
          const fullPath = path ? `${path}/${filename}` : filename;
          return {
            kind: 'file',
            name: filename,
            async createWritable() {
              let buffer = '';
              return {
                async write(chunk) {
                  buffer += chunk;
                },
                async close() {
                  writtenFiles.set(fullPath, buffer);
                }
              };
            }
          };
        }
      };
    }

    const mockRoot = createMockDirHandle();
    const primaryFile = await scaffoldProject(mockRoot, 'MyReactApp', 'react');

    assert.strictEqual(primaryFile, 'src/App.jsx');
    assert.ok(writtenFiles.has('src/App.jsx'));
    assert.ok(writtenFiles.has('src/main.jsx'));
    assert.ok(writtenFiles.has('package.json'));
    assert.ok(writtenFiles.has('vite.config.js'));

    const appContent = writtenFiles.get('src/App.jsx');
    assert.ok(appContent.includes('MyReactApp'));
  });
});
