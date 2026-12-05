import UpdateEmailUseCase from './update-email';
import UserRepository from '../../../domain/user/user.repository';
import UserEntity from '../../../domain/user/user.entity';
import UserId from '../../../domain/user/value-objects/user-id.vo';
import {NotFoundError, ValidationError} from '@shared/errors';

describe('UpdateEmailUseCase', () => {
    let repository: jest.Mocked<UserRepository>;
    let useCase: UpdateEmailUseCase;
    const userId = new UserId('user-1');

    beforeEach(() => {
        repository = {
            findById: jest.fn(),
            save: jest.fn().mockImplementation(async (user: UserEntity) => user),
        };
        useCase = new UpdateEmailUseCase(repository);
    });

    it('saves normalized email for the user', async () => {
        const user = UserEntity.create({id: userId});
        repository.findById.mockResolvedValue(user);

        const result = await useCase.execute(userId, ' Me@Example.com ');

        expect(repository.findById).toHaveBeenCalledWith(userId);
        expect(result.email?.value).toBe('me@example.com');
        expect(result.id).toBe(user.id);
        expect(user.email).toBeNull();
    });

    it('throws NotFoundError when user does not exist', async () => {
        repository.findById.mockResolvedValue(null);

        await expect(useCase.execute(userId, 'me@example.com')).rejects.toThrow(NotFoundError);
        expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects invalid email without touching the repository', async () => {
        await expect(useCase.execute(userId, 'not-an-email')).rejects.toThrow(ValidationError);
        expect(repository.findById).not.toHaveBeenCalled();
    });
});
