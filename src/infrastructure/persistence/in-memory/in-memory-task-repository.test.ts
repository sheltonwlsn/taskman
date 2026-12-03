import { describeTaskRepositoryContract } from "../task-repository.contract";
import { InMemoryTaskRepository } from "./in-memory-task-repository";

describeTaskRepositoryContract("InMemoryTaskRepository", () => new InMemoryTaskRepository());
