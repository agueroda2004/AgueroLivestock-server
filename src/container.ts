import type { IAuthService } from "./services/interfaces/auth.interface";
import type { IUserService } from "./services/interfaces/user.interface";
import type { ILandService } from "./services/interfaces/land.interface";
import type { IRaceService } from "./services/interfaces/race.interface";
import type { ICattleService } from "./services/interfaces/cattle.interface";
import type { ICattleMovementService } from "./services/interfaces/cattle-movement.interface";
import type { ITransactionService } from "./services/interfaces/transaction.interface";
import type { IDashboardService } from "./services/interfaces/dashboard.interface";
import { UserService } from "./services/user.service";
import { AuthService } from "./services/auth.service";
import { LandService } from "./services/land.service";
import { RaceService } from "./services/race.service";
import { CattleService } from "./services/cattle.service";
import { CattleMovementService } from "./services/cattle-movement.service";
import { TransactionService } from "./services/transaction.service";
import { DashboardService } from "./services/dashboard.service";

export interface Container {
  userService: IUserService;
  authService: IAuthService;
  landService: ILandService;
  raceService: IRaceService;
  cattleService: ICattleService;
  cattleMovementService: ICattleMovementService;
  transactionService: ITransactionService;
  dashboardService: IDashboardService;
}

export function createContainer(): Container {
  return {
    userService: new UserService(),
    authService: new AuthService(),
    landService: new LandService(),
    raceService: new RaceService(),
    cattleService: new CattleService(),
    cattleMovementService: new CattleMovementService(),
    transactionService: new TransactionService(),
    dashboardService: new DashboardService(),
  };
}
