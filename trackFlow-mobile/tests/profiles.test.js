import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { buildProfileFile, createPitch, extractProfiles, mergePitches, normalizeSender, suggestPitch } from '../src/utils/profiles';
import { MAX_RESUME_BYTES, changeResumes, createResume, loadResumes, parseResumes, serializeResumes } from '../src/utils/resumes';
import { buildEmailFile } from '../src/utils/emailFile';
import { base64ToBytes, bytesToBase64, decodedSize } from '../src/utils/base64';
import { fromBrowserFile } from '../src/platform/files';
import { contentToBase64 } from '../src/platform/resumeStore';

const bytes = Uint8Array.from({ length: 100000 }, (_, i) => (i * 7) % 256);
const file = (name, content = bytes) => fromBrowserFile(new File([content], name));
const read = async (blob) => new Uint8Array(await blob.arrayBuffer());

describe('pitch profiles', () => {
  it('picks the profile matching the job, else the first', () => {
    const [back, front] = [{ ...createPitch(), keywords: ['java'] }, { ...createPitch(), keywords: ['react'] }];
    expect(suggestPitch({ position: 'Dev', keySkills: ['React'] }, [back, front])).toBe(front);
    expect(suggestPitch({ position: 'Chef' }, [back, front])).toBe(back);
    expect(suggestPitch(null, [])).toBeNull();
  });

  it('merges by id', () => {
    expect(mergePitches([{ id: 'a' }, { id: 'b' }], [{ id: 'a', name: 'new' }])).toEqual([{ id: 'b' }, { id: 'a', name: 'new' }]);
  });
});

describe('resumes', () => {
  it('rejects unsuitable files', async () => {
    await expect(createResume('a', file('cv.txt'))).rejects.toThrow('PDF or Word');
    await expect(createResume('a', file('cv.pdf', ''))).rejects.toThrow('empty');
    await expect(createResume('a', file('cv.pdf', new Uint8Array(MAX_RESUME_BYTES + 1)))).rejects.toThrow('limit');
  });

  it('stores one per profile, then replaces and removes it', async () => {
    await changeResumes({ put: [await createResume('a', file('one.pdf')), await createResume('b', file('b.docx'))] });
    await changeResumes({ put: [await createResume('a', file('two.PDF'))], remove: ['b'] });
    expect((await loadResumes()).map(r => [r.pitchId, r.name, r.type])).toEqual([['a', 'two.PDF', 'application/pdf']]);
  });

  it('survive an export and import unchanged', async () => {
    const pitch = createPitch();
    const resumes = await serializeResumes([await createResume(pitch.id, file('cv.pdf'))]);
    const text = JSON.stringify(buildProfileFile(normalizeSender(), [pitch], resumes));
    const [resume] = extractProfiles(JSON.parse(text)).resumes;
    expect(resume).toMatchObject({ pitchId: pitch.id, name: 'cv.pdf', size: bytes.length });
    expect(await read(resume.content)).toEqual(bytes);
  });

  it('tells files from before resumes apart, and skips damaged or unmatched ones', () => {
    expect(parseResumes(undefined, [])).toBeNull();
    const good = { pitchId: 'a', name: 'cv.pdf', data: btoa('x') };
    const list = [good, { ...good, data: '%%%' }, { ...good, name: 'cv.html' }, { ...good, pitchId: 'gone' }, null];
    expect(parseResumes(list, [{ id: 'a' }])).toHaveLength(1);
  });
});

it('measures base64 without decoding it', () => {
  ['', 'a', 'ab', 'abc'].forEach(text => expect(decodedSize(btoa(text))).toBe(text.length));
  expect(decodedSize('YQ')).toBe(1);
  ['%%%', 'abcde', 'a=b='].forEach(text => expect(decodedSize(text)).toBeNull());
});

it('builds an email file with an intact attachment and safe headers', async () => {
  const { name, type, content } = await createResume('a', file('Résumé "1".pdf'));
  const attachment = { name, type, base64: await contentToBase64(content) };
  const text = buildEmailFile({ to: 'a@b.c\r\nBcc: x@y.z', subject: 'Zoë', body: 'Hi • there', attachment });
  expect(text).not.toMatch(/^Bcc:/m);
  expect(text).toContain(`Subject: =?UTF-8?B?${bytesToBase64(new TextEncoder().encode('Zoë'))}?=`);
  const parts = text.split(/--trackflow-[\da-f-]+\r\n/).slice(1, 3).map(part => part.split('\r\n\r\n')[1].split('\r\n--')[0].replace(/\s/g, ''));
  expect(new TextDecoder().decode(base64ToBytes(parts[0]))).toBe('Hi • there');
  expect(base64ToBytes(parts[1])).toEqual(bytes);
});
