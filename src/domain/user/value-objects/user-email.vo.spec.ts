import UserEmail from './user-email.vo';
import {ValidationError} from '@shared/errors';

describe('UserEmail', () => {
    it('normalizes case and whitespace', () => {
        expect(new UserEmail('  John.Doe@Example.COM ').value).toBe('john.doe@example.com');
    });

    it.each(['a@b.co', 'user+tag@mail.example.org'])('accepts %s', (value) => {
        expect(() => new UserEmail(value)).not.toThrow();
    });

    it.each(['', 'plain', 'no-at.example.com', 'a@b', 'a b@c.com', `${'a'.repeat(250)}@b.com`])('rejects "%s"', (value) => {
        expect(() => new UserEmail(value)).toThrow(ValidationError);
    });
});
