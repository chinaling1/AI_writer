import fs from 'fs/promises';
import path from 'path';
import mammoth from 'mammoth';
import Store from 'electron-store';

interface RecentFile {
  path: string;
  name: string;
  lastOpened: number;
}

interface StoredData {
  recentFiles: RecentFile[];
}

const store = new Store<StoredData>();

export class FileService {
  async readFile(filePath: string): Promise<{ content: string; type: string }> {
    const ext = path.extname(filePath).toLowerCase();
    
    switch (ext) {
      case '.txt':
      case '.md':
      case '.tex':
        return this.readTextFile(filePath);
      case '.docx':
        return this.readDocxFile(filePath);
      case '.pdf':
        return this.readPdfFile(filePath);
      case '.bib':
        return this.readBibTeXFile(filePath);
      case '.ris':
        return this.readRISFile(filePath);
      case '.enw':
        return this.readEndNoteFile(filePath);
      default:
        throw new Error('不支持的文件格式');
    }
  }

  private async readTextFile(filePath: string): Promise<{ content: string; type: string }> {
    const content = await fs.readFile(filePath, 'utf-8');
    this.addToRecent(filePath);
    return { content, type: 'text' };
  }

  private async readDocxFile(filePath: string): Promise<{ content: string; type: string }> {
    const buffer = await fs.readFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    this.addToRecent(filePath);
    return { content: result.value, type: 'docx' };
  }

  private async readPdfFile(filePath: string): Promise<{ content: string; type: string }> {
    const buffer = await fs.readFile(filePath);
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    this.addToRecent(filePath);
    return { content: data.text, type: 'pdf' };
  }

  private async readBibTeXFile(filePath: string): Promise<{ content: string; type: string }> {
    const content = await fs.readFile(filePath, 'utf-8');
    this.addToRecent(filePath);
    return { content, type: 'bibtex' };
  }

  private async readRISFile(filePath: string): Promise<{ content: string; type: string }> {
    const content = await fs.readFile(filePath, 'utf-8');
    this.addToRecent(filePath);
    return { content, type: 'ris' };
  }

  private async readEndNoteFile(filePath: string): Promise<{ content: string; type: string }> {
    const content = await fs.readFile(filePath, 'utf-8');
    this.addToRecent(filePath);
    return { content, type: 'endnote' };
  }

  async saveFile(filePath: string, content: string): Promise<boolean> {
    await fs.writeFile(filePath, content, 'utf-8');
    return true;
  }

  async exportFile(filePath: string, data: { content: string; format: string }): Promise<boolean> {
    await fs.writeFile(filePath, data.content, 'utf-8');
    return true;
  }

  private addToRecent(filePath: string) {
    const recentFiles = store.get('recentFiles') || [];
    const existingIndex = recentFiles.findIndex(f => f.path === filePath);
    
    const entry: RecentFile = {
      path: filePath,
      name: path.basename(filePath),
      lastOpened: Date.now(),
    };

    if (existingIndex >= 0) {
      recentFiles[existingIndex] = entry;
    } else {
      recentFiles.unshift(entry);
      if (recentFiles.length > 10) {
        recentFiles.pop();
      }
    }

    store.set('recentFiles', recentFiles);
  }

  getRecentFiles(): RecentFile[] {
    return store.get('recentFiles') || [];
  }
}
