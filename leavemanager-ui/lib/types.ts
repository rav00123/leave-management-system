export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

// Matches LeaveRequestResponse from the backend
export type Leave = {
  id: number;
  employeeName: string;
  employeeEmail: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: LeaveStatus;
};

// Matches LeaveRequestDto (what we send)
export type LeaveInput = {
  fromDate: string;
  toDate: string;
  reason: string;
};