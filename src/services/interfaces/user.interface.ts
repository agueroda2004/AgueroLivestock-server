import type { CreateUserDTO, UpdateUserDTO } from "../../types/user";

export interface IUserService {
  createUser(data: CreateUserDTO): Promise<string>;
  updateUser(id: string, data: UpdateUserDTO): Promise<string>;
  deleteUser(id: string): Promise<string>;
}
