import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DecorationService } from './decorationService';

// Mock vscode module
vi.mock('vscode', () => ({
  Range: class Range {
    constructor(
      public startLine: number,
      public startChar: number,
      public endLine: number,
      public endChar: number
    ) {}
  },
  Position: class Position {
    constructor(public line: number, public character: number) {}
  },
  window: {
    createTextEditorDecorationType: vi.fn(() => ({ dispose: vi.fn() })),
  },
  MarkdownString: class MarkdownString {
    constructor(public value: string) {}
  },
}));

// Helper to create a mock TextDocument
function createMockDocument(text: string) {
  const lines = text.split('\n');
  return {
    getText: () => text,
    positionAt: (offset: number) => {
      let remaining = offset;
      for (let line = 0; line < lines.length; line++) {
        const lineLength = lines[line].length + 1; // +1 for newline
        if (remaining < lineLength) {
          return { line, character: remaining };
        }
        remaining -= lineLength;
      }
      return { line: lines.length - 1, character: lines[lines.length - 1].length };
    },
  } as any;
}

describe('DecorationService', () => {
  let service: DecorationService;

  beforeEach(() => {
    service = new DecorationService();
  });

  describe('findAllOccurrences', () => {
    it('should find basic keyword matches', () => {
      const doc = createMockDocument('hello world hello');
      const ranges = service.findAllOccurrences(doc, 'hello');
      
      expect(ranges).toHaveLength(2);
    });

    it('should return empty array for empty keyword', () => {
      const doc = createMockDocument('hello world');
      const ranges = service.findAllOccurrences(doc, '');
      
      expect(ranges).toHaveLength(0);
    });

    it('should handle special regex characters', () => {
      const doc = createMockDocument('test (foo) and [bar] and $100');
      
      // Test parentheses
      const parenRanges = service.findAllOccurrences(doc, '(foo)');
      expect(parenRanges).toHaveLength(1);
      
      // Test brackets
      const bracketRanges = service.findAllOccurrences(doc, '[bar]');
      expect(bracketRanges).toHaveLength(1);
      
      // Test dollar sign
      const dollarRanges = service.findAllOccurrences(doc, '$100');
      expect(dollarRanges).toHaveLength(1);
    });

    it('should handle dots and asterisks', () => {
      const doc = createMockDocument('file.txt and a* pattern');
      
      const dotRanges = service.findAllOccurrences(doc, 'file.txt');
      expect(dotRanges).toHaveLength(1);
      
      const asteriskRanges = service.findAllOccurrences(doc, 'a*');
      expect(asteriskRanges).toHaveLength(1);
    });
  });
});
