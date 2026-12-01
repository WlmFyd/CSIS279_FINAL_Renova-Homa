import type {
  UserType,
  BuildingType,
  TicketUrgency,
  TicketStatus,
} from "./enums";

export type User = {
  id: number;
  name: string;
  email: string | null;
  type: UserType;
};

export type Building = {
  id: number;
  name: string;
  type: BuildingType;
  ticketCount?: number | null;
};

export type Ticket = {
  id: number;
  title: string;
  desc: string;
  urgency: TicketUrgency;
  status: TicketStatus;
  allowComments: boolean;
  fromUser: User;
  forBuilding: Building;
};

export type Comment = {
  id: number;
  text: string;
  fromUser: User;
};
