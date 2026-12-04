import { describeTagRepositoryContract } from "../tag-repository.contract";
import { InMemoryTagRepository } from "./in-memory-tag-repository";

describeTagRepositoryContract("InMemoryTagRepository", () => new InMemoryTagRepository());
