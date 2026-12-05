import {ValidationError} from "@shared/errors";

export class UserEmail {
    static readonly MAX_LENGTH = 254;

    private readonly normalized: string;

    constructor(
        value: string,
    ) {
        const normalized = (value ?? "").trim().toLowerCase();

        if (normalized.length > UserEmail.MAX_LENGTH || !UserEmail.isValid(normalized)) {
            throw new ValidationError("Invalid email");
        }

        this.normalized = normalized;
    }

    get value(): string {
        return this.normalized;
    }

    private static isValid(value: string): boolean {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }

    equals(other: UserEmail): boolean {
        return this.value === other.value;
    }

    toString(): string {
        return this.value;
    }
}

export default UserEmail;
