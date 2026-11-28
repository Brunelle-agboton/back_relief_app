import { painTone } from '@/utils/painScale';

describe('painTone', () => {
  it('classe la note sur les trois paliers du thème', () => {
    expect(painTone(1)).toBe('goodDeep');
    expect(painTone(3)).toBe('goodDeep');
    expect(painTone(4)).toBe('warn');
    expect(painTone(6)).toBe('warn');
    expect(painTone(7)).toBe('dangerDeep');
    expect(painTone(10)).toBe('dangerDeep');
  });

  it('reste neutre sans note', () => {
    // Une zone jamais notée ne doit pas apparaître « verte », ce qui se
    // lirait comme « pas de douleur » alors que rien n'a été déclaré.
    expect(painTone(0)).toBe('muted');
    expect(painTone(Number.NaN)).toBe('muted');
  });
});
