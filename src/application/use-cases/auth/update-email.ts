import UserRepository from "../../../domain/user/user.repository";
import UserEntity from "../../../domain/user/user.entity";
import UserId from "../../../domain/user/value-objects/user-id.vo";
import UserEmail from "../../../domain/user/value-objects/user-email.vo";
import {NotFoundError} from "@shared/errors";

/** Сохраняет email пользователя. Email не уникальный и не подтверждается (подтверждение — отдельная задача). */
export class UpdateEmailUseCase {
    constructor(
        private readonly userRepository: UserRepository,
    ) {
    }

    async execute(userId: UserId, email: string): Promise<UserEntity> {
        const userEmail = new UserEmail(email);

        const user = await this.userRepository.findById(userId);

        if (!user) {
            throw new NotFoundError('User');
        }

        return this.userRepository.save(user.changeEmail(userEmail));
    }
}

export default UpdateEmailUseCase;
