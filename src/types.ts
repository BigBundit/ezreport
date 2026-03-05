export enum UpdateStatus {
  COMPLETED = "Update Completed Successfully",
  PENDING = "Update Pending",
  FAILED = "Update Failed",
  IN_PROGRESS = "Update In Progress",
}

export interface UpdateItem {
  id: string;
  name: string;
  oldVersion: string;
  newVersion: string;
}

export interface TestItem {
  id: string;
  testCase: string;
  result: "OK" | "FAILED" | "N/A";
}

export interface UpdateReport {
  website: string;
  date: string;
  operator: string;
  backup: "Completed" | "Pending" | "N/A";
  maintenanceMode: "Enabled" | "Disabled" | "N/A";
  updates: UpdateItem[];
  tests: TestItem[];
  issues: string;
  status: UpdateStatus;
}
