import AnonymousSignInUseCase from './anonymous-sign-in';
import UserRepository from '../../../domain/user/user.repository';
import DeviceRepository from '../../../domain/device/device.repository';
import SessionRepository from '../../../domain/session/session.repository';
import TokenService from '../../ports/token-service.port';
import AuthTransactionRunner, {AuthUnitOfWork} from '../../ports/unit-of-work.port';
import UserEventsPublisher from '../../ports/user-events.port';
import DeviceId from '../../../domain/device/value-objects/device-id.vo';
import UserEntity from '../../../domain/user/user.entity';
import DeviceEntity from '../../../domain/device/device.entity';
import SessionEntity from '../../../domain/session/session.entity';
import SessionAccessToken from '../../../domain/session/value-objects/session-access-token.vo';
import SessionRefreshToken from '../../../domain/session/value-objects/sesion-refresh-token.vo';

describe('AnonymousSignInUseCase', () => {
    const deviceId = new DeviceId('test-device-id');

    let users: jest.Mocked<UserRepository>;
    let devices: jest.Mocked<DeviceRepository>;
    let uow: { users: jest.Mocked<UserRepository>; devices: jest.Mocked<DeviceRepository>; sessions: jest.Mocked<SessionRepository>; userEvents: jest.Mocked<UserEventsPublisher> };
    let transactionRunner: jest.Mocked<AuthTransactionRunner>;
    let tokens: jest.Mocked<TokenService>;
    let useCase: AnonymousSignInUseCase;

    beforeEach(() => {
        users = {findById: jest.fn(), save: jest.fn()};
        devices = {findByDeviceId: jest.fn(), save: jest.fn()};
        uow = {
            users: {findById: jest.fn(), save: jest.fn()},
            devices: {findByDeviceId: jest.fn(), save: jest.fn()},
            sessions: {findByRefreshToken: jest.fn(), save: jest.fn(), deleteByUserId: jest.fn()},
            userEvents: {userCreated: jest.fn()},
        };
        transactionRunner = {
            run: jest.fn((work: (u: AuthUnitOfWork) => Promise<unknown>) => work(uow)) as unknown as AuthTransactionRunner['run'],
        } as jest.Mocked<AuthTransactionRunner>;
        tokens = {
            generateAccessToken: jest.fn().mockReturnValue(new SessionAccessToken('access-token')),
            generateRefreshToken: jest.fn().mockReturnValue(new SessionRefreshToken('refresh-token')),
            verifyAccessToken: jest.fn(),
            verifyRefreshToken: jest.fn(),
        };

        useCase = new AnonymousSignInUseCase(users, devices, transactionRunner, tokens);
    });

    it('новое устройство: пользователь, устройство, сессия и user.created — в одной транзакции', async () => {
        devices.findByDeviceId.mockResolvedValue(null);

        const result = await useCase.execute(deviceId);

        expect(transactionRunner.run).toHaveBeenCalledTimes(1);
        expect(uow.users.save).toHaveBeenCalledTimes(1);
        expect(uow.userEvents.userCreated).toHaveBeenCalledWith(uow.users.save.mock.calls[0][0]);
        expect(uow.devices.save).toHaveBeenCalledTimes(1);
        expect(uow.sessions.save).toHaveBeenCalledWith(result);
        // запись идёт только через репозитории транзакции
        expect(users.save).not.toHaveBeenCalled();
        expect(devices.save).not.toHaveBeenCalled();
        expect(result).toBeInstanceOf(SessionEntity);
        expect(result.accessToken.value).toBe('access-token');
    });

    it('известное устройство: только новая сессия, без user.created', async () => {
        const user = UserEntity.create();
        devices.findByDeviceId.mockResolvedValue(DeviceEntity.create({deviceId, userId: user.id}));
        users.findById.mockResolvedValue(user);

        const result = await useCase.execute(deviceId);

        expect(users.findById).toHaveBeenCalledWith(user.id);
        expect(uow.users.save).not.toHaveBeenCalled();
        expect(uow.devices.save).not.toHaveBeenCalled();
        expect(uow.userEvents.userCreated).not.toHaveBeenCalled();
        expect(uow.sessions.save).toHaveBeenCalledWith(result);
        expect(result.userId.equals(user.id)).toBe(true);
    });

    it('устройство есть, а пользователя нет — создаётся пользователь и событие', async () => {
        const user = UserEntity.create();
        devices.findByDeviceId.mockResolvedValue(DeviceEntity.create({deviceId, userId: user.id}));
        users.findById.mockResolvedValue(null);

        await useCase.execute(deviceId);

        expect(uow.users.save).toHaveBeenCalledTimes(1);
        expect(uow.userEvents.userCreated).toHaveBeenCalledTimes(1);
        expect(uow.devices.save).not.toHaveBeenCalled();
    });

    describe('перенос со старого ID устройства (TASK-1)', () => {
        const legacyId = new DeviceId('TP1A.220624.014');

        it('новый ID неизвестен, старый известен — новое устройство привязывается к владельцу старого', async () => {
            const owner = UserEntity.create();
            devices.findByDeviceId.mockImplementation(async (id) =>
                id.equals(legacyId) ? DeviceEntity.create({deviceId: legacyId, userId: owner.id}) : null);
            users.findById.mockResolvedValue(owner);

            const result = await useCase.execute(deviceId, legacyId);

            expect(users.findById).toHaveBeenCalledWith(owner.id);
            expect(uow.users.save).not.toHaveBeenCalled();
            expect(uow.userEvents.userCreated).not.toHaveBeenCalled();
            expect(uow.devices.save).toHaveBeenCalledTimes(1);
            const saved = uow.devices.save.mock.calls[0][0] as DeviceEntity;
            expect(saved.deviceId.value).toBe('test-device-id');
            expect(saved.userId.equals(owner.id)).toBe(true);
            expect(result.userId.equals(owner.id)).toBe(true);
        });

        it('новый ID уже известен — старый не смотрим', async () => {
            const user = UserEntity.create();
            devices.findByDeviceId.mockResolvedValue(DeviceEntity.create({deviceId, userId: user.id}));
            users.findById.mockResolvedValue(user);

            await useCase.execute(deviceId, legacyId);

            expect(devices.findByDeviceId).toHaveBeenCalledTimes(1);
            expect(devices.findByDeviceId).toHaveBeenCalledWith(deviceId);
            expect(uow.devices.save).not.toHaveBeenCalled();
        });

        it('старый ID тоже неизвестен — новый пользователь', async () => {
            devices.findByDeviceId.mockResolvedValue(null);

            const result = await useCase.execute(deviceId, legacyId);

            expect(uow.users.save).toHaveBeenCalledTimes(1);
            expect(uow.userEvents.userCreated).toHaveBeenCalledTimes(1);
            expect(result.userId.equals((uow.users.save.mock.calls[0][0] as UserEntity).id)).toBe(true);
        });

        it('два новых устройства без старого ID — разные пользователи', async () => {
            devices.findByDeviceId.mockResolvedValue(null);

            const a = await useCase.execute(new DeviceId('uuid-a'));
            const b = await useCase.execute(new DeviceId('uuid-b'));

            expect(a.userId.equals(b.userId)).toBe(false);
        });
    });

    it('ошибка внутри транзакции пробрасывается (транзакция откатывается раннером)', async () => {
        devices.findByDeviceId.mockResolvedValue(null);
        uow.sessions.save.mockRejectedValue(new Error('db down'));

        await expect(useCase.execute(deviceId)).rejects.toThrow('db down');
    });
});
