import UserEntity from "../../domain/user/user.entity";

/**
 * События о пользователях для других сервисов.
 */
export interface UserEventsPublisher {
    userCreated(user: UserEntity): Promise<void>;
}

export default UserEventsPublisher;
