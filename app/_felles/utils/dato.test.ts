import { describe, expect, it } from 'vitest';

import { formaterLangDato } from './dato.ts';

describe('formaterLangDato', () => {
    it('formaterer som «29. november 2026»', () => {
        expect(formaterLangDato(new Date('2026-11-29T10:00:00.000Z'))).toBe('29. november 2026');
    });

    it('bruker norsk tid rundt midnatt', () => {
        expect(formaterLangDato(new Date('2026-11-28T23:30:00.000Z'))).toBe('29. november 2026');
    });
});
