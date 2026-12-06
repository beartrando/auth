import SessionEntity from "./session.entity";
import UserId from "../user/value-objects/user-id.vo";
import SessionRefreshToken from "./value-objects/sesion-refresh-token.vo";

export interface SessionRepository {
    findByRefreshToken(refreshToken: SessionRefreshToken): Promise<SessionEntity | null>;

    save(session: SessionEntity): Promise<void>;

    deleteByUserId(userId: UserId): Promise<void>;
}

export default SessionRepository;
