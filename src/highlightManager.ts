import * as vscode from 'vscode';
import { ColorManager } from './colorManager';
import { DecorationService } from './decorationService';

/**
 * Information about a highlighted keyword
 */
export interface HighlightInfo {
    keyword: string;
    color: string;
    decorationType: vscode.TextEditorDecorationType;
    ranges: vscode.Range[];
}

/**
 * HighlightManager manages all keyword highlights across documents.
 * Coordinates ColorManager and DecorationService to provide highlighting functionality.
 */
export class HighlightManager {
    // Map: documentUri -> Map<keyword, HighlightInfo>
    private highlights: Map<string, Map<string, HighlightInfo>> = new Map();
    private colorManager: ColorManager;
    private decorationService: DecorationService;
    private statusBarItem: vscode.StatusBarItem;

    constructor() {
        this.colorManager = new ColorManager();
        this.decorationService = new DecorationService();
        
        // Create status bar item (aligned to the right)
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            100
        );
    }

    /**
     * Highlights all occurrences of a keyword in the editor.
     * If the keyword is already highlighted, removes the highlight (toggle behavior).
     * 
     * @param editor - The text editor
     * @param keyword - The keyword to highlight
     * @returns The number of occurrences highlighted, or 0 if highlight was removed
     */
    highlightKeyword(editor: vscode.TextEditor, keyword: string): number {
        if (!keyword) {
            return 0;
        }

        const docUri = editor.document.uri.toString();
        
        // Check if keyword is already highlighted (toggle behavior)
        const docHighlights = this.highlights.get(docUri);
        if (docHighlights?.has(keyword)) {
            this.clearHighlight(docUri, keyword);
            return 0;
        }

        // Find all occurrences
        const ranges = this.decorationService.findAllOccurrences(editor.document, keyword);
        if (ranges.length === 0) {
            return 0;
        }


        // Assign color and create decoration
        const color = this.colorManager.assignColor(keyword);
        const decorationType = this.decorationService.createDecorationType(color);

        // Apply decorations with hover tooltip
        this.decorationService.applyDecorations(editor, decorationType, ranges, keyword);

        // Store highlight info
        const highlightInfo: HighlightInfo = {
            keyword,
            color,
            decorationType,
            ranges
        };

        if (!this.highlights.has(docUri)) {
            this.highlights.set(docUri, new Map());
        }
        this.highlights.get(docUri)!.set(keyword, highlightInfo);

        // Update status bar
        this.updateStatusBar(docUri);

        return ranges.length;
    }

    /**
     * Clears the highlight for a specific keyword in a document.
     * 
     * @param docUri - The document URI
     * @param keyword - The keyword to clear
     */
    clearHighlight(docUri: string, keyword: string): void {
        const docHighlights = this.highlights.get(docUri);
        if (!docHighlights) {
            return;
        }

        const highlightInfo = docHighlights.get(keyword);
        if (!highlightInfo) {
            return;
        }

        // Dispose decoration type
        highlightInfo.decorationType.dispose();
        
        // Release color
        this.colorManager.releaseColor(keyword);
        
        // Remove from map
        docHighlights.delete(keyword);
        
        // Clean up empty document entry
        if (docHighlights.size === 0) {
            this.highlights.delete(docUri);
        }

        // Update status bar
        this.updateStatusBar(docUri);
    }

    /**
     * Clears all highlights for a specific document.
     * 
     * @param docUri - The document URI
     */
    clearAllHighlights(docUri: string): void {
        const docHighlights = this.highlights.get(docUri);
        if (!docHighlights) {
            return;
        }

        // Dispose all decoration types and release colors
        for (const [keyword, highlightInfo] of docHighlights) {
            highlightInfo.decorationType.dispose();
            this.colorManager.releaseColor(keyword);
        }

        // Clear the document's highlights
        this.highlights.delete(docUri);

        // Update status bar
        this.updateStatusBar(docUri);
    }

    /**
     * Gets the highlighted keyword at a specific position in the editor.
     * 
     * @param editor - The text editor
     * @param position - The position to check
     * @returns The keyword at the position, or undefined if none
     */
    getHighlightAtPosition(editor: vscode.TextEditor, position: vscode.Position): string | undefined {
        const docUri = editor.document.uri.toString();
        const docHighlights = this.highlights.get(docUri);
        
        if (!docHighlights) {
            return undefined;
        }

        for (const [keyword, highlightInfo] of docHighlights) {
            for (const range of highlightInfo.ranges) {
                if (range.contains(position)) {
                    return keyword;
                }
            }
        }

        return undefined;
    }

    /**
     * Refreshes highlights for the current editor.
     * Re-applies decorations when switching between editors.
     * 
     * @param editor - The text editor
     */
    refreshHighlights(editor: vscode.TextEditor): void {
        const docUri = editor.document.uri.toString();
        const docHighlights = this.highlights.get(docUri);
        
        if (!docHighlights) {
            return;
        }

        for (const highlightInfo of docHighlights.values()) {
            this.decorationService.applyDecorations(
                editor,
                highlightInfo.decorationType,
                highlightInfo.ranges,
                highlightInfo.keyword
            );
        }
    }

    /**
     * Gets the count of highlighted keywords for a document.
     * 
     * @param docUri - The document URI
     * @returns The number of highlighted keywords
     */
    getHighlightCount(docUri: string): number {
        const docHighlights = this.highlights.get(docUri);
        return docHighlights?.size ?? 0;
    }

    /**
     * Gets all highlighted keywords for a document.
     * 
     * @param docUri - The document URI
     * @returns Array of highlighted keywords
     */
    getHighlightedKeywords(docUri: string): string[] {
        const docHighlights = this.highlights.get(docUri);
        return docHighlights ? Array.from(docHighlights.keys()) : [];
    }

    /**
     * Updates the status bar to show highlight count and keywords.
     * Hides the status bar when no highlights are active.
     * 
     * @param docUri - The document URI
     */
    updateStatusBar(docUri: string): void {
        const docHighlights = this.highlights.get(docUri);
        
        if (!docHighlights || docHighlights.size === 0) {
            // Hide status bar when no highlights active
            this.statusBarItem.hide();
            return;
        }

        // Calculate total occurrence count
        let totalOccurrences = 0;
        const keywords: string[] = [];
        
        for (const [keyword, highlightInfo] of docHighlights) {
            totalOccurrences += highlightInfo.ranges.length;
            keywords.push(keyword);
        }

        // Update status bar text with highlight count
        const keywordCount = docHighlights.size;
        this.statusBarItem.text = `$(highlight) ${totalOccurrences} highlights (${keywordCount} keyword${keywordCount > 1 ? 's' : ''})`;
        
        // Set tooltip to show all highlighted keywords
        this.statusBarItem.tooltip = `Highlighted keywords:\n${keywords.map(k => `• "${k}"`).join('\n')}`;
        
        // Show the status bar item
        this.statusBarItem.show();
    }

    /**
     * Gets the status bar item for subscription management.
     * 
     * @returns The status bar item
     */
    getStatusBarItem(): vscode.StatusBarItem {
        return this.statusBarItem;
    }

    /**
     * Cleans up all highlights when the extension is deactivated.
     */
    dispose(): void {
        for (const docHighlights of this.highlights.values()) {
            for (const highlightInfo of docHighlights.values()) {
                highlightInfo.decorationType.dispose();
            }
        }
        this.highlights.clear();
        this.colorManager.reset();
        this.statusBarItem.dispose();
    }
}
