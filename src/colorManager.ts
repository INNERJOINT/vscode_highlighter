/**
 * ColorManager handles the allocation and cycling of highlight colors.
 * Provides 6 distinct colors with transparency for keyword highlighting.
 */
export class ColorManager {
    private readonly colors: string[] = [
        '#FFEB3B80', // 黄色 (Yellow)
        '#4CAF5080', // 绿色 (Green)
        '#2196F380', // 蓝色 (Blue)
        '#E91E6380', // 粉色 (Pink)
        '#FF980080', // 橙色 (Orange)
        '#9C27B080', // 紫色 (Purple)
    ];

    private colorIndex: number = 0;
    private usedColors: Map<string, string> = new Map(); // keyword -> color

    /**
     * Gets the next color in the cycle.
     * Cycles back to the first color after all colors have been used.
     */
    getNextColor(): string {
        const color = this.colors[this.colorIndex];
        this.colorIndex = (this.colorIndex + 1) % this.colors.length;
        return color;
    }

    /**
     * Assigns a color to a keyword.
     * If the keyword already has a color, returns the existing color.
     * Otherwise, assigns the next available color.
     */
    assignColor(keyword: string): string {
        const existingColor = this.usedColors.get(keyword);
        if (existingColor) {
            return existingColor;
        }

        const color = this.getNextColor();
        this.usedColors.set(keyword, color);
        return color;
    }

    /**
     * Releases the color assigned to a keyword.
     * The color becomes available for reuse in the cycle.
     */
    releaseColor(keyword: string): void {
        this.usedColors.delete(keyword);
    }

    /**
     * Resets all color assignments and the color index.
     */
    reset(): void {
        this.usedColors.clear();
        this.colorIndex = 0;
    }

    /**
     * Gets the color currently assigned to a keyword.
     * Returns undefined if the keyword has no assigned color.
     */
    getColorForKeyword(keyword: string): string | undefined {
        return this.usedColors.get(keyword);
    }

    /**
     * Checks if a keyword has an assigned color.
     */
    hasKeyword(keyword: string): boolean {
        return this.usedColors.has(keyword);
    }

    /**
     * Gets the total number of available colors.
     */
    getColorCount(): number {
        return this.colors.length;
    }
}
