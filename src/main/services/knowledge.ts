import type { KnowledgeBase, KnowledgeDocument } from '../../shared/types';
import Store from 'electron-store';
import { v4 as uuidv4 } from 'uuid';

interface StoredData {
  knowledgeBases: KnowledgeBase[];
}

const store = new Store<StoredData>();

export class KnowledgeService {
  getAll(): KnowledgeBase[] {
    return store.get('knowledgeBases') || [];
  }

  get(id: string): KnowledgeBase | null {
    const bases = store.get('knowledgeBases') || [];
    return bases.find(b => b.id === id) || null;
  }

  create(data: { name: string; description?: string }): KnowledgeBase {
    const bases = store.get('knowledgeBases') || [];
    const newBase: KnowledgeBase = {
      id: uuidv4(),
      name: data.name,
      description: data.description,
      documents: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    bases.push(newBase);
    store.set('knowledgeBases', bases);
    return newBase;
  }

  update(id: string, data: Partial<KnowledgeBase>): KnowledgeBase | null {
    const bases = store.get('knowledgeBases') || [];
    const index = bases.findIndex(b => b.id === id);
    
    if (index < 0) return null;
    
    bases[index] = {
      ...bases[index],
      ...data,
      updatedAt: Date.now(),
    };
    
    store.set('knowledgeBases', bases);
    return bases[index];
  }

  delete(id: string): boolean {
    const bases = store.get('knowledgeBases') || [];
    const filtered = bases.filter(b => b.id !== id);
    store.set('knowledgeBases', filtered);
    return true;
  }

  addDocument(knowledgeBaseId: string, document: Omit<KnowledgeDocument, 'id' | 'addedAt'>): KnowledgeBase | null {
    const bases = store.get('knowledgeBases') || [];
    const index = bases.findIndex(b => b.id === knowledgeBaseId);
    
    if (index < 0) return null;
    
    const newDoc: KnowledgeDocument = {
      id: uuidv4(),
      name: document.name,
      type: document.type,
      content: document.content,
      summary: document.summary,
      embedding: document.embedding,
      addedAt: Date.now(),
    };
    
    bases[index].documents.push(newDoc);
    bases[index].updatedAt = Date.now();
    
    store.set('knowledgeBases', bases);
    return bases[index];
  }

  removeDocument(knowledgeBaseId: string, documentId: string): KnowledgeBase | null {
    const bases = store.get('knowledgeBases') || [];
    const index = bases.findIndex(b => b.id === knowledgeBaseId);
    
    if (index < 0) return null;
    
    bases[index].documents = bases[index].documents.filter(d => d.id !== documentId);
    bases[index].updatedAt = Date.now();
    
    store.set('knowledgeBases', bases);
    return bases[index];
  }

  search(query: string, knowledgeBaseId?: string): KnowledgeDocument[] {
    const bases = store.get('knowledgeBases') || [];
    const results: KnowledgeDocument[] = [];
    const lowerQuery = query.toLowerCase();
    
    for (const base of bases) {
      if (knowledgeBaseId && base.id !== knowledgeBaseId) continue;
      
      for (const doc of base.documents) {
        if (
          doc.name.toLowerCase().includes(lowerQuery) ||
          doc.content.toLowerCase().includes(lowerQuery) ||
          (doc.summary && doc.summary.toLowerCase().includes(lowerQuery))
        ) {
          results.push(doc);
        }
      }
    }
    
    return results;
  }
}
