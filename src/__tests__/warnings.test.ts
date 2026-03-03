import { describe, it, expect } from 'vitest';
import { generateWarnings } from '../warnings.js';

describe('generateWarnings', () => {
  it('should include SEND_ALL when no change', () => {
    const warnings = generateWarnings(500, 5, false, false);
    expect(warnings.some(w => w.code === 'SEND_ALL')).toBe(true);
  });

  it('should not include SEND_ALL when change exists', () => {
    const warnings = generateWarnings(500, 5, true, false);
    expect(warnings.some(w => w.code === 'SEND_ALL')).toBe(false);
  });

  it('should include HIGH_FEE when fee > 1M sats', () => {
    const warnings = generateWarnings(1_500_000, 10, true, false);
    expect(warnings.some(w => w.code === 'HIGH_FEE')).toBe(true);
  });

  it('should include HIGH_FEE when fee_rate > 200', () => {
    const warnings = generateWarnings(5000, 250, true, false);
    expect(warnings.some(w => w.code === 'HIGH_FEE')).toBe(true);
  });

  it('should include RBF_SIGNALING when rbf_signaling is true', () => {
    const warnings = generateWarnings(500, 5, true, true);
    expect(warnings.some(w => w.code === 'RBF_SIGNALING')).toBe(true);
  });

  it('should not include RBF_SIGNALING when rbf_signaling is false', () => {
    const warnings = generateWarnings(500, 5, true, false);
    expect(warnings.some(w => w.code === 'RBF_SIGNALING')).toBe(false);
  });
});
