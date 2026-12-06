import {SqlExecutor} from "@shared/pg-boss-manager";
import JobUserEventsPublisher from "./job-user-events.publisher";
import JobService from "../job/service";
import UserEntity from "../../domain/user/user.entity";

describe("JobUserEventsPublisher", () => {
    const user = UserEntity.create();

    function jobService() {
        return {enqueue: jest.fn(), enqueueTx: jest.fn()};
    }

    it("с транзакцией — enqueueTx в той же транзакции", async () => {
        const jobs = jobService();
        const tx = {} as SqlExecutor;

        await new JobUserEventsPublisher(jobs as unknown as JobService, "user.created", tx).userCreated(user);

        expect(jobs.enqueueTx).toHaveBeenCalledWith("user.created", expect.objectContaining({id: user.id.value}), tx);
        expect(jobs.enqueue).not.toHaveBeenCalled();
    });

    it("без транзакции — обычный enqueue", async () => {
        const jobs = jobService();

        await new JobUserEventsPublisher(jobs as unknown as JobService, "user.created").userCreated(user);

        expect(jobs.enqueue).toHaveBeenCalledWith("user.created", expect.objectContaining({id: user.id.value}));
        expect(jobs.enqueueTx).not.toHaveBeenCalled();
    });
});
