import { describe, it, expect, beforeEach } from 'vitest';
import { ColorManager } from './colorManager';

describe('ColorManager', () => {
  let colorManager: ColorManager;

  beforeEach(() => {
    colorManager = new ColorManager();
  });

  describe('color cycling', () => {
    it('should cycle through all 6 colors', () => {
      const colors: string[] = [];
      for (let i = 0; i < 6; i++) {
        colors.push(colorManager.getNextColor());
      }

      // All 6 colors should be unique
      const uniqueColors = new Set(colors);
      expect(uniqueColors.size).toBe(6);
    });

    it('should reuse colors after full cycle', () => {
      const firstCycle: string[] = [];
      for (let i = 0; i < 6; i++) {
        firstCycle.push(colorManager.getNextColor());
      }

      // Get the 7th color - should be the same as the 1st
      const seventhColor = colorManager.getNextColor();
      expect(seventhColor).toBe(firstCycle[0]);

      // Get the 8th color - should be the same as the 2nd
      const eighthColor = colorManager.getNextColor();
      expect(eighthColor).toBe(firstCycle[1]);
    });
  });

  describe('assignColor', () => {
    it('should return the same color for the same keyword', () => {
      const color1 = colorManager.assignColor('test');
      const color2 = colorManager.assignColor('test');
      expect(color1).toBe(color2);
    });

    it('should assign different colors to different keywords', () => {
      const color1 = colorManager.assignColor('keyword1');
      const color2 = colorManager.assignColor('keyword2');
      expect(color1).not.toBe(color2);
    });
  });

  describe('releaseColor', () => {
    it('should allow reassignment after release', () => {
      colorManager.assignColor('test');
      colorManager.releaseColor('test');
      expect(colorManager.hasKeyword('test')).toBe(false);
    });
  });

  describe('reset', () => {
    it('should clear all assignments and reset color index', () => {
      colorManager.assignColor('keyword1');
      colorManager.assignColor('keyword2');
      colorManager.reset();

      expect(colorManager.hasKeyword('keyword1')).toBe(false);
      expect(colorManager.hasKeyword('keyword2')).toBe(false);
      
      // After reset, should start from first color again
      const firstColor = colorManager.getNextColor();
      colorManager.reset();
      const resetColor = colorManager.getNextColor();
      expect(firstColor).toBe(resetColor);
    });
  });
});
