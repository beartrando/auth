import DeviceRepository from "../../../domain/device/device.repository";
import UserRepository from "../../../domain/user/user.repository";
import DeviceId from "../../../domain/device/value-objects/device-id.vo";
import UserEntity from "../../../domain/user/user.entity";
import DeviceEntity from "../../../domain/device/device.entity";
import SessionEntity from "../../../domain/session/session.entity";
import TokenService from "../../ports/token-service.port";
import AuthTransactionRunner from "../../ports/unit-of-work.port";

/**
 * Анонимный вход по устройству. Новый пользователь, устройство, сессия и событие
 * `user.created` записываются в одной транзакции: либо всё, либо ничего.
 *
 * `legacyDeviceId` — прежний ID того же устройства (старые клиенты Android слали
 * номер прошивки). Если `deviceId` ещё не известен, а `legacyDeviceId` известен,
 * новое устройство привязывается к его владельцу: игрок остаётся в своём аккаунте.
 * Запись о старом ID не удаляется.
 */
export class AnonymousSignInUseCase {

    constructor(
        private readonly userRepository: UserRepository,
        private readonly deviceRepository: DeviceRepository,
        private readonly transactionRunner: AuthTransactionRunner,
        private readonly tokenService: TokenService,
    ) {
    }

    async execute(deviceId: DeviceId, legacyDeviceId?: DeviceId): Promise<SessionEntity> {
        let user: UserEntity | null = null;

        let device = await this.deviceRepository.findByDeviceId(deviceId);

        const owner = device ?? (legacyDeviceId && !legacyDeviceId.equals(deviceId)
            ? await this.deviceRepository.findByDeviceId(legacyDeviceId)
            : null);

        if (owner) {
            user = await this.userRepository.findById(owner.userId);
        }

        return this.transactionRunner.run(async (uow) => {
            if (!user) {
                user = UserEntity.create();
                await uow.users.save(user);
                await uow.userEvents.userCreated(user);
            }

            if (!device) {
                device = DeviceEntity.create({deviceId, userId: user.id});
                await uow.devices.save(device);
            }

            const session = SessionEntity.create({
                userId: user.id,
                accessToken: this.tokenService.generateAccessToken(user.id),
                refreshToken: this.tokenService.generateRefreshToken(user.id),
            });

            await uow.sessions.save(session);

            return session;
        });
    }
}

export default AnonymousSignInUseCase;
