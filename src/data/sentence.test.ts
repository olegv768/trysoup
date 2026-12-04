import { describe, expect, it } from 'vitest';
import { firstSentence } from './sentence';

describe('firstSentence', () => {
  it('takes the first sentence', () => {
    expect(firstSentence('A free tool. You describe the run. It trains.')).toBe('A free tool.');
    expect(firstSentence('Works today? Yes.')).toBe('Works today?');
  });

  it('keeps abbreviations-free text and text without an end whole', () => {
    expect(firstSentence('One sentence only')).toBe('One sentence only');
    expect(firstSentence('W'.repeat(600))).toHaveLength(600);
  });

  it('handles Arabic and CJK punctuation', () => {
    expect(firstSentence('مرحبا بالعالم. نص آخر.')).toBe('مرحبا بالعالم.');
    expect(firstSentence('你好，世界。第二句。')).toBe('你好，世界。');
  });

  it('does not split inside version numbers or decimals', () => {
    expect(firstSentence('Version 0.78.0 is out. More soon.')).toBe('Version 0.78.0 is out.');
    expect(firstSentence('Peak 3.32 GB of memory. Fast.')).toBe('Peak 3.32 GB of memory.');
  });
});
