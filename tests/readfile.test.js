import { describe, it, expect } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { kindOf, wordText, readDocx, fixBullets, fixSkills, tidy, readFile } from '../src/readfile.js';

/** A one-file zip, enough to stand in for a .docx. */
function zip(name, text) {
  const n = Buffer.from(name), raw = Buffer.from(text), data = deflateRawSync(raw);
  const loc = Buffer.alloc(30); loc.writeUInt32LE(0x04034b50, 0); loc.writeUInt16LE(8, 8); loc.writeUInt16LE(n.length, 26);
  const cen = Buffer.alloc(46); cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(8, 10); cen.writeUInt32LE(data.length, 20); cen.writeUInt32LE(raw.length, 24); cen.writeUInt16LE(n.length, 28);
  const at = 30 + n.length + data.length;
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([loc, n, data, cen, n, end])).buffer;
}
const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));

describe('reading job posts from files', () => {
  it('goes by the first bytes before the name', () => {
    expect(kindOf(bytes('%PDF-1.7'), 'x.png', 'image/png')).toBe('pdf');
    expect(kindOf(bytes('PK\x03\x04'), 'a.docx')).toBe('docx');
    expect(kindOf(bytes('\xD0\xCF\x11\xE0'), 'a.doc')).toBe('doc');
    expect(kindOf(bytes('\xFF\xD8'), 'a.JPG')).toBe('image');
    expect(kindOf(bytes('MZ'), 'a.exe')).toBe('');
  });
  it('reads a Word file, with bullets, line breaks and special characters', async () => {
    const p = (t, pr = '') => `<w:p>${pr}<w:r><w:t>${t}</w:t></w:r></w:p>`;
    const text = await readDocx(zip('word/document.xml', p('Data Analyst') + p('SQL &amp; Python', '<w:pPr><w:numPr/></w:pPr>') + p('A<w:br/>B', '<w:pPr><w:jc/></w:pPr>')));
    expect(text).toBe('Data Analyst\n- SQL & Python\nA\nB\n');
    await expect(readDocx(zip('other.txt', 'hi'))).rejects.toThrow('Word document');
  });
  it('leaves out Word\'s second copy of a text box', () => {
    expect(wordText('<w:t>One</w:t><mc:Fallback><w:t>One</w:t></mc:Fallback>')).toBe('One');
  });
  it('repairs bullets misread from a photo and keeps real words', () => {
    expect(fixBullets('• SQL\n© Python\ne Excel\neasy work')).toBe('- SQL\n- Python\n- Excel\neasy work');
    expect(tidy('a  b \r\n\n\n\nc')).toBe('a b\n\nc');
  });
  it('repairs skill names misread from a photo', () => {
    expect(fixSkills('Power Bl, SQl, MySQ1, Al/ML and Ul/UX. Blue')).toBe('Power BI, SQL, MySQL, AI/ML and UI/UX. Blue');
  });
  it('explains files it can\'t use', async () => {
    await expect(readFile(new File([bytes('\xD0\xCF\x11\xE0....')], 'a.doc'))).rejects.toThrow('.docx');
    await expect(readFile(new File(['MZ'], 'a.exe'))).rejects.toThrow('photo, PDF or Word');
  });
});
