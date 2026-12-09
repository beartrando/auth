import {SqlExecutor} from "@shared/pg-boss-manager";
import UserEventsPublisher from "../../application/ports/user-events.port";
import UserEntity from "../../domain/user/user.entity";
import JobService from "../job/service";
import UserProtoMapper from "../grpc/mappers/user.proto.mapper";

/**
 * Публикация `user.created` через pg-boss. С транзакцией — задача ставится в той же
 * транзакции БД (outbox): событие уйдёт, только если транзакция зафиксирована.
 */
export class JobUserEventsPublisher implements UserEventsPublisher {
    constructor(
        private readonly jobService: JobService,
        private readonly userCreatedTopic: string,
        private readonly tx?: SqlExecutor,
    ) {
    }

    async userCreated(user: UserEntity): Promise<void> {
        const payload = UserProtoMapper.toProto(user);

        if (this.tx) {
            await this.jobService.enqueueTx(this.userCreatedTopic, payload, this.tx);
            return;
        }

        await this.jobService.enqueue(this.userCreatedTopic, payload);
    }
}

export default JobUserEventsPublisher;
