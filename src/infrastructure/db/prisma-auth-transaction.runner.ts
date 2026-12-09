import {PrismaClient} from "@prisma/client";
import {AuthTransactionRunner, AuthUnitOfWork} from "../../application/ports/unit-of-work.port";
import PrismaUserRepository from "./repositories/prisma-user.repository";
import PrismaDeviceRepository from "./repositories/prisma-device.repository";
import PrismaSessionRepository from "./repositories/prisma-session.repository";
import JobUserEventsPublisher from "../events/job-user-events.publisher";
import JobService from "../job/service";

/**
 * Транзакция Prisma: репозитории и outbox-публикация работают через один tx-клиент.
 */
export class PrismaAuthTransactionRunner implements AuthTransactionRunner {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly jobService: JobService,
        private readonly userCreatedTopic: string,
    ) {
    }

    run<T>(work: (uow: AuthUnitOfWork) => Promise<T>): Promise<T> {
        return this.prisma.$transaction(tx => work({
            users: new PrismaUserRepository(tx),
            devices: new PrismaDeviceRepository(tx),
            sessions: new PrismaSessionRepository(tx),
            userEvents: new JobUserEventsPublisher(this.jobService, this.userCreatedTopic, tx),
        }));
    }
}

export default PrismaAuthTransactionRunner;
