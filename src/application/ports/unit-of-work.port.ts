import UserRepository from "../../domain/user/user.repository";
import DeviceRepository from "../../domain/device/device.repository";
import SessionRepository from "../../domain/session/session.repository";
import UserEventsPublisher from "./user-events.port";

/**
 * Репозитории и публикация событий, привязанные к одной транзакции:
 * всё, что сделано через них внутри `run`, фиксируется или откатывается целиком.
 */
export interface AuthUnitOfWork {
    users: UserRepository;
    devices: DeviceRepository;
    sessions: SessionRepository;
    userEvents: UserEventsPublisher;
}

export interface AuthTransactionRunner {
    run<T>(work: (uow: AuthUnitOfWork) => Promise<T>): Promise<T>;
}

export default AuthTransactionRunner;
