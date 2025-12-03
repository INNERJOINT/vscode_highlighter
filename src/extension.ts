import * as vscode from 'vscode';
import { HighlightManager } from './highlightManager';

// Singleton instance of HighlightManager
let highlightManager: HighlightManager;

export function activate(context: vscode.ExtensionContext) {
    console.log('Keyword Highlighter is now active');

    // Initialize HighlightManager
    highlightManager = new HighlightManager();

    // Register highlight command (Requirement 1.1, 1.2, 4.1)
    const highlightCommand = vscode.commands.registerCommand(
        'keyword-highlighter.highlight',
        () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                return;
            }

            const selection = editor.selection;
            const selectedText = editor.document.getText(selection);

            // Handle no selection case with info message (Requirement 1.2)
            if (!selectedText || selectedText.trim() === '') {
                vscode.window.showInformationMessage('Please select text to highlight');
                return;
            }

            // Call HighlightManager.highlightKeyword (Requirement 1.1)
            highlightManager.highlightKeyword(editor, selectedText);
        }
    );

    // Register clear all command (Requirement 3.1, 4.2)
    const clearAllCommand = vscode.commands.registerCommand(
        'keyword-highlighter.clearAll',
        () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                return;
            }

            const docUri = editor.document.uri.toString();
            highlightManager.clearAllHighlights(docUri);
        }
    );

    // Register clear this command (Requirement 3.2, 4.3)
    const clearThisCommand = vscode.commands.registerCommand(
        'keyword-highlighter.clearThis',
        () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                return;
            }

            const position = editor.selection.active;
            const keyword = highlightManager.getHighlightAtPosition(editor, position);

            if (keyword) {
                const docUri = editor.document.uri.toString();
                highlightManager.clearHighlight(docUri, keyword);
            }
        }
    );

    // Subscribe to document close event (Requirement 3.3)
    // Clean up highlights when document closes
    const onDocumentClose = vscode.workspace.onDidCloseTextDocument((document) => {
        const docUri = document.uri.toString();
        highlightManager.clearAllHighlights(docUri);
    });

    // Subscribe to active editor change event (Requirement 1.1)
    // Refresh highlights when switching editors
    const onActiveEditorChange = vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (editor) {
            highlightManager.refreshHighlights(editor);
            // Update status bar for the new active document
            const docUri = editor.document.uri.toString();
            highlightManager.updateStatusBar(docUri);
        }
    });

    // Add subscriptions
    context.subscriptions.push(
        highlightCommand,
        clearAllCommand,
        clearThisCommand,
        highlightManager.getStatusBarItem(),
        onDocumentClose,
        onActiveEditorChange
    );
}

export function deactivate() {
    if (highlightManager) {
        highlightManager.dispose();
    }
}
