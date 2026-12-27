import { describe, it, expect } from 'vitest';
import { qrSvg } from '../core/share/qr';

describe('qrSvg', () => {
  it('encodes a short link into a scalable SVG QR', async () => {
    const res = await qrSvg('https://careerstudio.dhurta.org/#/view?r=gABCDEF', 200);
    expect(res).not.toBeNull();
    expect(res!.svg).toContain('<svg');
    expect(res!.svg).toContain('<path');
    expect(res!.svg).toContain('viewBox');
    expect(res!.modules).toBeGreaterThan(0);
  });

  it('encodes a realistic (~2 KB) photo-less share link', async () => {
    const link = 'https://careerstudio.dhurta.org/#/view?r=g' + 'A'.repeat(2000);
    const res = await qrSvg(link);
    expect(res).not.toBeNull();
    // A link this long needs a high, dense QR version.
    expect(res!.modules).toBeGreaterThan(100);
  });

  it('returns null when the data is too long for any QR version', async () => {
    const res = await qrSvg('x'.repeat(6000)); // beyond version-40 byte capacity
    expect(res).toBeNull();
  });
});
