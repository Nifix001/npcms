import type {
  Database,
} from "@/types/database.types";

import type {
  AdminRole,
} from "@/types/auth.types";

import type {
  AdministratorActivityType,
} from "../constants/administrator-activity.constants";

export type AdministratorActivityRow =
  Database extends {
    public: {
      Tables: infer Tables;
    };
  }
    ? Tables extends {
        administrator_activity_logs: {
          Row: infer Row;
        };
      }
      ? Row
      : never
    : never;

export interface AdministratorActivityFilters {
  search: string;

  activityType:
    AdministratorActivityType | "ALL";

  page: number;

  pageSize: number;
}

export type AdministratorActivitySource =
  | "administrator_invitations"
  | "admin_memberships"
  | "profiles";

export interface AdministratorActivityRecord {
  id: string;

  activityType:
    AdministratorActivityType;

  actorUserId: string | null;

  actorName: string | null;

  actorRole: AdminRole | null;

  targetUserId: string | null;

  targetName: string | null;

  targetRole: AdminRole | null;

  targetStateName: string | null;

  previousTargetStateName:
    string | null;

  sourceTable:
    AdministratorActivitySource;

  details: Record<string, unknown>;

  createdAt: string;
}

export interface AdministratorActivitySummary {
  total: number;

  invitations: number;

  assignmentChanges: number;

  accountStatusChanges: number;

  profileUpdates: number;

  last24Hours: number;
}

export interface AdministratorActivityResult {
  records:
    AdministratorActivityRecord[];

  total: number;

  page: number;

  pageSize: number;

  summary:
    AdministratorActivitySummary;
}