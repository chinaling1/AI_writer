import type { PaperReference, PaperAnalysis } from '../../shared/types';
import Store from 'electron-store';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';

interface StoredData {
  paperReferences: PaperReference[];
}

const store = new Store<StoredData>();

export class PaperService {
  async importBibTeX(filePath: string): Promise<PaperReference[]> {
    const content = await fs.readFile(filePath, 'utf-8');
    return this.parseBibTeX(content);
  }

  private parseBibTeX(content: string): PaperReference[] {
    const references: PaperReference[] = [];
    const entryRegex = /@(\w+)\s*\{([^,]+),\s*([\s\S]*?)\n\}/g;
    let match;

    while ((match = entryRegex.exec(content)) !== null) {
      const type = match[1].toLowerCase() as PaperReference['type'];
      const id = match[2];
      const fields = match[3];

      const ref: PaperReference = {
        id: uuidv4(),
        type: this.mapBibTeXType(type),
        title: '',
        authors: [],
        bibtex: match[0],
      };

      const fieldRegex = /(\w+)\s*=\s*[{|"]([^}|"]+)[}|"]/g;
      let fieldMatch;
      while ((fieldMatch = fieldRegex.exec(fields)) !== null) {
        const fieldName = fieldMatch[1].toLowerCase();
        const fieldValue = fieldMatch[2].trim();

        switch (fieldName) {
          case 'title':
            ref.title = fieldValue;
            break;
          case 'author':
            ref.authors = fieldValue.split(' and ').map(a => a.trim());
            break;
          case 'year':
            ref.year = fieldValue;
            break;
          case 'journal':
          case 'booktitle':
            ref.journal = fieldValue;
            break;
          case 'volume':
            ref.volume = fieldValue;
            break;
          case 'number':
            ref.number = fieldValue;
            break;
          case 'pages':
            ref.pages = fieldValue;
            break;
          case 'publisher':
            ref.publisher = fieldValue;
            break;
          case 'doi':
            ref.doi = fieldValue;
            break;
          case 'url':
            ref.url = fieldValue;
            break;
          case 'abstract':
            ref.abstract = fieldValue;
            break;
          case 'keywords':
            ref.keywords = fieldValue.split(',').map(k => k.trim());
            break;
        }
      }

      if (ref.title) {
        references.push(ref);
      }
    }

    return references;
  }

  private mapBibTeXType(type: string): PaperReference['type'] {
    const typeMap: Record<string, PaperReference['type']> = {
      'article': 'article',
      'book': 'book',
      'inproceedings': 'inproceedings',
      'conference': 'inproceedings',
      'phdthesis': 'phdthesis',
      'mastersthesis': 'mastersthesis',
      'misc': 'misc',
    };
    return typeMap[type] || 'misc';
  }

  async importRIS(filePath: string): Promise<PaperReference[]> {
    const content = await fs.readFile(filePath, 'utf-8');
    return this.parseRIS(content);
  }

  private parseRIS(content: string): PaperReference[] {
    const references: PaperReference[] = [];
    const lines = content.split('\n');
    let currentRef: Partial<PaperReference> | null = null;

    for (const line of lines) {
      const tag = line.substring(0, 2).trim();
      const value = line.substring(6).trim();

      if (tag === 'TY') {
        if (currentRef && currentRef.title) {
          references.push({
            id: uuidv4(),
            type: currentRef.type || 'misc',
            title: currentRef.title || '',
            authors: currentRef.authors || [],
            year: currentRef.year,
            journal: currentRef.journal,
            volume: currentRef.volume,
            number: currentRef.number,
            pages: currentRef.pages,
            publisher: currentRef.publisher,
            doi: currentRef.doi,
            url: currentRef.url,
            abstract: currentRef.abstract,
            keywords: currentRef.keywords,
          });
        }
        currentRef = {
          type: this.mapRISType(value),
          authors: [],
        };
      } else if (currentRef) {
        switch (tag) {
          case 'TI':
          case 'T1':
            currentRef.title = value;
            break;
          case 'AU':
          case 'A1':
            currentRef.authors?.push(value);
            break;
          case 'PY':
            currentRef.year = value;
            break;
          case 'JO':
          case 'JF':
            currentRef.journal = value;
            break;
          case 'VL':
            currentRef.volume = value;
            break;
          case 'IS':
            currentRef.number = value;
            break;
          case 'SP':
            currentRef.pages = value;
            break;
          case 'PB':
            currentRef.publisher = value;
            break;
          case 'DO':
            currentRef.doi = value;
            break;
          case 'UR':
            currentRef.url = value;
            break;
          case 'AB':
          case 'N2':
            currentRef.abstract = value;
            break;
          case 'KW':
            currentRef.keywords = currentRef.keywords || [];
            currentRef.keywords.push(value);
            break;
        }
      }
    }

    if (currentRef && currentRef.title) {
      references.push({
        id: uuidv4(),
        type: currentRef.type || 'misc',
        title: currentRef.title || '',
        authors: currentRef.authors || [],
        year: currentRef.year,
        journal: currentRef.journal,
        volume: currentRef.volume,
        number: currentRef.number,
        pages: currentRef.pages,
        publisher: currentRef.publisher,
        doi: currentRef.doi,
        url: currentRef.url,
        abstract: currentRef.abstract,
        keywords: currentRef.keywords,
      });
    }

    return references;
  }

  private mapRISType(risType: string): PaperReference['type'] {
    const typeMap: Record<string, PaperReference['type']> = {
      'JOUR': 'article',
      'BOOK': 'book',
      'CONF': 'inproceedings',
      'THES': 'phdthesis',
      'UNPB': 'misc',
    };
    return typeMap[risType.toUpperCase()] || 'misc';
  }

  async importPDF(filePath: string): Promise<PaperAnalysis> {
    const buffer = await fs.readFile(filePath);
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    
    return this.analyzePaper(data.text, path.basename(filePath));
  }

  analyzePaper(text: string, filename?: string): PaperAnalysis {
    const lines = text.split('\n').filter(l => l.trim());
    const analysis: PaperAnalysis = {
      title: this.extractTitle(lines),
      abstract: this.extractAbstract(text),
      authors: this.extractAuthors(lines),
      keywords: this.extractKeywords(text),
      sections: this.extractSections(text),
      references: this.extractReferences(text),
    };

    return analysis;
  }

  private extractTitle(lines: string[]): string {
    for (let i = 0; i < Math.min(10, lines.length); i++) {
      const line = lines[i].trim();
      if (line.length > 10 && line.length < 200 && !line.includes('Abstract')) {
        return line;
      }
    }
    return '';
  }

  private extractAbstract(text: string): string {
    const abstractMatch = text.match(/abstract[:\s]*([\s\S]*?)(?=\n\s*(?:keywords|introduction|1\.|1\s))/i);
    return abstractMatch ? abstractMatch[1].trim().substring(0, 1000) : '';
  }

  private extractAuthors(lines: string[]): string[] {
    const authors: string[] = [];
    for (let i = 1; i < Math.min(5, lines.length); i++) {
      const line = lines[i].trim();
      if (line.includes('@') || line.includes('University') || line.includes('Department')) {
        break;
      }
      if (line.length > 3 && line.length < 100) {
        const names = line.split(/[,;,&]/).map(n => n.trim()).filter(n => n.length > 2);
        authors.push(...names);
      }
    }
    return authors.slice(0, 10);
  }

  private extractKeywords(text: string): string[] {
    const keywordsMatch = text.match(/keywords[:\s]*([\s\S]*?)(?=\n\s*\n|\n\s*(?:1\.|introduction))/i);
    if (keywordsMatch) {
      return keywordsMatch[1]
        .split(/[,;]/)
        .map(k => k.trim())
        .filter(k => k.length > 2 && k.length < 50)
        .slice(0, 10);
    }
    return [];
  }

  private extractSections(text: string): { title: string; content: string }[] {
    const sections: { title: string; content: string }[] = [];
    const sectionRegex = /(?:^|\n)\s*(\d+\.?\s+[A-Z][^\n]+)\n([\s\S]*?)(?=(?:\n\s*\d+\.?\s+[A-Z])|$)/g;
    let match;

    while ((match = sectionRegex.exec(text)) !== null) {
      sections.push({
        title: match[1].trim(),
        content: match[2].trim().substring(0, 500),
      });
    }

    return sections.slice(0, 20);
  }

  private extractReferences(text: string): PaperReference[] {
    const references: PaperReference[] = [];
    const refMatch = text.match(/references[:\s]*([\s\S]*?)$/i);
    
    if (refMatch) {
      const refText = refMatch[1];
      const refLines = refText.split(/\n\s*\d+[.)]\s*/).filter(l => l.trim());
      
      for (const refLine of refLines.slice(0, 50)) {
        const authorMatch = refLine.match(/^([^.]+)\./);
        const yearMatch = refLine.match(/\((\d{4})\)/);
        const titleMatch = refLine.match(/\.\s*([^.]+)\./);
        
        if (authorMatch || titleMatch) {
          references.push({
            id: uuidv4(),
            type: 'misc',
            title: titleMatch?.[1]?.trim() || refLine.substring(0, 100),
            authors: authorMatch?.[1]?.split(/[,;&]/).map(a => a.trim()) || [],
            year: yearMatch?.[1],
          });
        }
      }
    }

    return references;
  }

  getReferences(): PaperReference[] {
    return store.get('paperReferences') || [];
  }

  saveReference(reference: Partial<PaperReference>): PaperReference {
    const refs = store.get('paperReferences') || [];
    const existingIndex = refs.findIndex(r => r.id === reference.id);

    if (existingIndex >= 0 && reference.id) {
      refs[existingIndex] = { ...refs[existingIndex], ...reference } as PaperReference;
    } else {
      const newRef: PaperReference = {
        id: uuidv4(),
        type: reference.type || 'misc',
        title: reference.title || '',
        authors: reference.authors || [],
        year: reference.year,
        journal: reference.journal,
        volume: reference.volume,
        number: reference.number,
        pages: reference.pages,
        publisher: reference.publisher,
        doi: reference.doi,
        url: reference.url,
        abstract: reference.abstract,
        keywords: reference.keywords,
        bibtex: reference.bibtex,
      };
      refs.push(newRef);
    }

    store.set('paperReferences', refs);
    return refs.find(r => r.id === reference.id) as PaperReference;
  }

  deleteReference(id: string): boolean {
    const refs = store.get('paperReferences') || [];
    const filtered = refs.filter(r => r.id !== id);
    store.set('paperReferences', filtered);
    return true;
  }
}
