import * as grpc from "@grpc/grpc-js";
import * as healthProto from '../../contracts/proto/common/health';
import * as authProto from '../../contracts/proto/auth';
import logger from "@shared/logger";
import AuthHandler from "./handlers/auth.handler";
import HealthHandler from "./handlers/health.handler";

export class GrpcService {
    private readonly server: grpc.Server;

    constructor(
        private readonly port: number,
        private readonly authHandler: AuthHandler,
        private readonly healthHandler: HealthHandler,
    ) {
        this.server = new grpc.Server();
    }

    async start(): Promise<void> {
        return new Promise<void>(
            (resolve, reject) => {
                this.addServices();
                this.server.bindAsync(
                    `0.0.0.0:${this.port}`,
                    grpc.ServerCredentials.createInsecure(),
                    (err, port) => {
                        if (err) {
                            logger.error(
                                {err},
                                '❌ Failed to start gRPC',
                            );

                            return reject(err);
                        }

                        logger.info(
                            `🟢 gRPC server started on port ${port}`,
                        );
                        resolve();
                    },
                );
            },
        );
    }

    stop() {
        this.server.forceShutdown();
    }

    private registerAuthService() {
        this.server.addService(authProto.AuthService, {
            anonymousSignIn: this.authHandler.anonymousSignIn.bind(this.authHandler),
            get: this.authHandler.get.bind(this.authHandler),
            logout: this.authHandler.logout.bind(this.authHandler),
            refreshTokens: this.authHandler.refreshTokens.bind(this.authHandler),
            updateEmail: this.authHandler.updateEmail.bind(this.authHandler),
        });
    }

    private registerHealthService() {
        this.server.addService(healthProto.HealthService, {
            check: this.healthHandler.check.bind(this.healthHandler),
            status: this.healthHandler.status.bind(this.healthHandler),
            livez: this.healthHandler.livez.bind(this.healthHandler),
            readyz: this.healthHandler.readyz.bind(this.healthHandler),
        });
    }

    private addServices() {
        this.registerAuthService();
        this.registerHealthService();
    }
}

export default GrpcService;
