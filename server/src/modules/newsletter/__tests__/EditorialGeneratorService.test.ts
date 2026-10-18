import { describe, it, expect } from 'vitest';
import { EditorialGeneratorService } from '../EditorialGeneratorService';

describe('EditorialGeneratorService', () => {
  const sampleContext = {
    cclPrice: 1215.0,
    oficialPrice: 1065.0,
    mepPrice: 1205.0,
    breachPercent: 14.08,
    riesgoPais: 505,
    reservasUsdM: 30412,
    topNewsHeadline: 'El BCRA extendió su racha compradora sumando divisas en el MULC',
  };

  it('generates an analytical executive summary and at least 3 bullet points', async () => {
    const result = await EditorialGeneratorService.generateEditorial(sampleContext);

    expect(result).toBeDefined();
    expect(result.executiveSummary).toBeTruthy();
    expect(typeof result.executiveSummary).toBe('string');
    expect(result.executiveSummary.length).toBeGreaterThan(50);

    expect(Array.isArray(result.keyHighlights)).toBe(true);
    expect(result.keyHighlights.length).toBeGreaterThanOrEqual(3);
  });

  it('includes numeric reference to brecha or dollar prices in the highlights', async () => {
    const result = await EditorialGeneratorService.generateEditorial(sampleContext);
    
    const combinedText = result.keyHighlights.join(' ');
    // Debe mencionar CCL, brecha o BCRA
    expect(
      combinedText.includes('CCL') ||
      combinedText.includes('14.08') ||
      combinedText.includes('BCRA') ||
      combinedText.includes('1.215')
    ).toBe(true);
  });
});
