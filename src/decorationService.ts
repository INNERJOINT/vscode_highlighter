import * as vscode from 'vscode';

/**
 * DecorationService handles the creation and application of text decorations
 * for keyword highlighting in VS Code editors.
 */
export class DecorationService {
    /**
     * Creates a TextEditorDecorationType with the specified background color.
     * Configures rendering options for optimal readability.
     * 
     * @param color - The background color in hex format (e.g., '#FFEB3B80')
     * @param keyword - The keyword being highlighted (for tooltip)
     * @returns A new TextEditorDecorationType instance
     */
    createDecorationType(color: string, keyword?: string): vscode.TextEditorDecorationType {
        return vscode.window.createTextEditorDecorationType({
            backgroundColor: color,
            borderRadius: '3px',
        });
    }

    /**
     * Creates decoration options with hover message for a specific range.
     * 
     * @param range - The range to decorate
     * @param keyword - The keyword text to show in tooltip
     * @returns DecorationOptions with hover message
     */
    createDecorationOptionsWithHover(range: vscode.Range, keyword: string): vscode.DecorationOptions {
        return {
            range,
            hoverMessage: new vscode.MarkdownString(`**Highlighted keyword:** \`${keyword}\``)
        };
    }

    /**
     * Finds all occurrences of a keyword in the document.
     * Handles special regex characters by escaping them.
     * 
     * @param document - The text document to search
     * @param keyword - The keyword to find
     * @returns An array of Range objects representing all occurrences
     */
    findAllOccurrences(document: vscode.TextDocument, keyword: string): vscode.Range[] {
        const ranges: vscode.Range[] = [];
        
        if (!keyword) {
            return ranges;
        }

        // Escape special regex characters in the keyword
        const escapedKeyword = this.escapeRegExp(keyword);
        const regex = new RegExp(escapedKeyword, 'g');
        const text = document.getText();

        let match: RegExpExecArray | null;
        while ((match = regex.exec(text)) !== null) {
            const startPos = document.positionAt(match.index);
            const endPos = document.positionAt(match.index + match[0].length);
            ranges.push(new vscode.Range(startPos, endPos));
        }

        return ranges;
    }

    /**
     * Applies decorations to the specified ranges in the editor.
     * 
     * @param editor - The text editor to apply decorations to
     * @param decorationType - The decoration type to apply
     * @param ranges - The ranges to decorate
     * @param keyword - Optional keyword for hover tooltip
     */
    applyDecorations(
        editor: vscode.TextEditor,
        decorationType: vscode.TextEditorDecorationType,
        ranges: vscode.Range[],
        keyword?: string
    ): void {
        if (keyword) {
            // Apply with hover tooltips
            const decorationOptions = ranges.map(range => 
                this.createDecorationOptionsWithHover(range, keyword)
            );
            editor.setDecorations(decorationType, decorationOptions);
        } else {
            editor.setDecorations(decorationType, ranges);
        }
    }

    /**
     * Clears decorations by disposing the decoration type.
     * 
     * @param decorationType - The decoration type to dispose
     */
    clearDecorations(decorationType: vscode.TextEditorDecorationType): void {
        decorationType.dispose();
    }

    /**
     * Escapes special regex characters in a string.
     * This ensures keywords with special characters are matched literally.
     * 
     * @param str - The string to escape
     * @returns The escaped string safe for use in a RegExp
     */
    private escapeRegExp(str: string): string {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
}
