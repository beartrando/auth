import GrpcServer from "@shared/grpc-server";
import * as healthProto from '../../contracts/proto/common/health';
import * as authProto from '../../contracts/proto/auth';
import AuthHandler from "./handlers/auth.handler";
import HealthHandler from "./handlers/health.handler";

export class GrpcService extends GrpcServer {
    constructor(
        port: number,
        authHandler: AuthHandler,
        healthHandler: HealthHandler,
    ) {
        super({port});

        this.register(authProto.AuthService, {
            anonymousSignIn: authHandler.anonymousSignIn.bind(authHandler),
            get: authHandler.get.bind(authHandler),
            logout: authHandler.logout.bind(authHandler),
            refreshTokens: authHandler.refreshTokens.bind(authHandler),
            updateEmail: authHandler.updateEmail.bind(authHandler),
        });

        this.register(healthProto.HealthService, {
            check: healthHandler.check.bind(healthHandler),
            status: healthHandler.status.bind(healthHandler),
            livez: healthHandler.livez.bind(healthHandler),
            readyz: healthHandler.readyz.bind(healthHandler),
        });
    }
}

export default GrpcService;
