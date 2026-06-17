export type ErrorTypes =
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "VALIDATION_ZOD_ERROR"
  | "INTERNAL_SERVER_ERROR"
  | "EMAIL_ALREADY_IN_USE"
  | "LAND_NAME_ALREADY_IN_USE"
  | "RACE_NAME_ALREADY_IN_USE"
  | "CATTLE_NAME_ALREADY_IN_USE"
  | "LAND_NOT_FOUND"
  | "RACE_NOT_FOUND"
  | "INVALID_CREDENTIALS"
  | "LAND_HAS_CATTLE_ASSOCIATED"
  | "RACE_HAS_CATTLE_ASSOCIATED"
  | "CATTLE_MOVEMENT_INVALID_FROM_LAND"
  | "CATTLE_MOVEMENT_SAME_LAND";

export type ConstructorParamsApiError = {
  message: string;
  statusCode: number;
  code: ErrorTypes;
  details?: any;
  reason?: string;
};
