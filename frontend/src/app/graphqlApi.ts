import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryApi } from "@reduxjs/toolkit/query";
import type { Building, Comment, Ticket, User } from "../types/models";

type GraphqlError = { message: string };
type GraphqlPayload<T> = { data?: T; errors?: GraphqlError[] };
export const graphqlApi = createApi({
  reducerPath: "graphqlApi",
  baseQuery: fakeBaseQuery<{ message: string }>(),
  tagTypes: [
    "Session",
    "Properties",
    "Tickets",
    "Users",
    "Requests",
    "Comments",
    "Support",
    "FaceProfile",
  ],
  endpoints: (builder) => ({
    me: builder.query<User, void>({
      queryFn: async (_arg, api) => {
        return requestGraphql(
          api,
          "query { me { id name email type } }",
          {},
          "me",
        );
      },
      providesTags: ["Session"],
    }),
    login: builder.mutation<User, { email: string; password: string }>({
      queryFn: async (variables, api) =>
        requestGraphql(
          api,
          "mutation($email: String!, $password: String!) { login(email: $email, password: $password) { id name email type } }",
          variables,
          "login",
        ),
      invalidatesTags: ["Session"],
    }),
    register: builder.mutation<
      User,
      { name: string; email: string; password: string }
    >({
      queryFn: async (input, api) =>
        requestGraphql(
          api,
          "mutation($input: RegisterInput!) { register(input: $input) { id name email type } }",
          { input },
          "register",
        ),
      invalidatesTags: ["Session"],
    }),
    googleLogin: builder.mutation<User, string>({
      queryFn: async (credential, api) =>
        requestGraphql(
          api,
          "mutation($credential: String!) { googleLogin(credential: $credential) { id name email type } }",
          { credential },
          "googleLogin",
        ),
      invalidatesTags: ["Session"],
    }),
    linkGoogleAccount: builder.mutation<User, string>({
      queryFn: async (credential, api) =>
        requestGraphql(
          api,
          "mutation($credential: String!) { linkGoogleAccount(credential: $credential) { id name email type } }",
          { credential },
          "linkGoogleAccount",
        ),
      invalidatesTags: ["Session"],
    }),
    googleAccountLinked: builder.query<boolean, void>({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { googleAccountLinked }",
          {},
          "googleAccountLinked",
        ),
      providesTags: ["Session"],
    }),
    sendSupportMessage: builder.mutation<
      boolean,
      { subject: string; message: string }
    >({
      queryFn: async (input, api) =>
        requestGraphql(
          api,
          "mutation($input: SupportInput!) { sendSupportMessage(input: $input) }",
          { input },
          "sendSupportMessage",
        ),
      invalidatesTags: ["Support"],
    }),
    hasMyFaceProfile: builder.query<boolean, void>({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { hasMyFaceProfile }",
          {},
          "hasMyFaceProfile",
        ),
      providesTags: ["FaceProfile"],
    }),
    enrollMyFace: builder.mutation<boolean, number[]>({
      queryFn: async (descriptor, api) =>
        requestGraphql(
          api,
          "mutation($input: FaceProfileInput!) { enrollMyFace(input: $input) }",
          { input: { descriptor } },
          "enrollMyFace",
        ),
      invalidatesTags: ["FaceProfile"],
    }),
    verifyMyFace: builder.mutation<
      { matched: boolean; similarity: number },
      number[]
    >({
      queryFn: async (descriptor, api) =>
        requestGraphql(
          api,
          "mutation($input: FaceProfileInput!) { verifyMyFace(input: $input) { matched similarity } }",
          { input: { descriptor } },
          "verifyMyFace",
        ),
    }),
    deleteMyFaceProfile: builder.mutation<boolean, void>({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "mutation { deleteMyFaceProfile }",
          {},
          "deleteMyFaceProfile",
        ),
      invalidatesTags: ["FaceProfile"],
    }),
    logout: builder.mutation<boolean, void>({
      queryFn: async (_arg, api) =>
        requestGraphql(api, "mutation { logout }", {}, "logout"),
      invalidatesTags: ["Session"],
    }),
    properties: builder.query<Building[], void>({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { properties { id name type } }",
          {},
          "properties",
        ),
      providesTags: ["Properties"],
    }),
    availableProperties: builder.query<Building[], void>({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { availableProperties { id name type } }",
          {},
          "availableProperties",
        ),
      providesTags: ["Properties"],
    }),
    property: builder.query<Building, number>({
      queryFn: async (id, api) =>
        requestGraphql(
          api,
          "query($id: Int!) { property(id: $id) { id name type ticketCount } }",
          { id },
          "property",
        ),
      providesTags: (_result, _error, id) => [{ type: "Properties", id }],
    }),
    tickets: builder.query<Ticket[], void>({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { tickets { id title desc urgency status allowComments fromUser { id name } forBuilding { id name } } }",
          {},
          "tickets",
        ),
      providesTags: ["Tickets"],
    }),
    ticket: builder.query<Ticket, number>({
      queryFn: async (id, api) =>
        requestGraphql(
          api,
          "query($id: Int!) { ticket(id: $id) { id title desc urgency status allowComments fromUser { id name } forBuilding { id name } } }",
          { id },
          "ticket",
        ),
      providesTags: (_result, _error, id) => [{ type: "Tickets", id }],
    }),
    comments: builder.query<Comment[], number>({
      queryFn: async (ticketId, api) =>
        requestGraphql(
          api,
          "query($ticketId: Int!) { commentsForTicket(ticketId: $ticketId) { id text fromUser { id name } } }",
          { ticketId },
          "commentsForTicket",
        ),
      providesTags: ["Comments"],
    }),
    users: builder.query<User[], void>({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { users { id name email type } }",
          {},
          "users",
        ),
      providesTags: ["Users"],
    }),
    adminMetrics: builder.query<
      {
        properties: number;
        users: number;
        tickets: number;
        openTickets: number;
        pendingRequests: number;
      },
      void
    >({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { adminMetrics { properties users tickets openTickets pendingRequests } }",
          {},
          "adminMetrics",
        ),
    }),
    joinRequests: builder.query<
      Array<{
        id: number;
        status: string;
        createdAt: string;
        user: User;
        building: Building;
      }>,
      void
    >({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { propertyJoinRequests { id status createdAt user { id name email } building { id name } } }",
          {},
          "propertyJoinRequests",
        ),
      providesTags: ["Requests"],
    }),
    myJoinRequests: builder.query<
      Array<{ id: number; status: string; building: Building }>,
      void
    >({
      queryFn: async (_arg, api) =>
        requestGraphql(
          api,
          "query { myPropertyJoinRequests { id status building { id name } } }",
          {},
          "myPropertyJoinRequests",
        ),
      providesTags: ["Requests"],
    }),
    createProperty: builder.mutation<
      Building,
      { name: string; type: string; landlordIds?: number[] }
    >({
      queryFn: async (input, api) =>
        requestGraphql(
          api,
          "mutation($input: CreateBuildingDto!) { createProperty(input: $input) { id name type } }",
          { input },
          "createProperty",
        ),
      invalidatesTags: ["Properties"],
    }),
    updateProperty: builder.mutation<
      Building,
      { id: number; input: { name?: string; type?: string } }
    >({
      queryFn: async ({ id, input }, api) =>
        requestGraphql(
          api,
          "mutation($id: Int!, $input: UpdateBuildingDto!) { updateProperty(id: $id, input: $input) { id name type } }",
          { id, input },
          "updateProperty",
        ),
      invalidatesTags: ["Properties"],
    }),
    assignLandlord: builder.mutation<
      Building,
      { propertyId: number; userId: number }
    >({
      queryFn: async (variables, api) =>
        requestGraphql(
          api,
          "mutation($propertyId: Int!, $userId: Int!) { assignLandlord(propertyId: $propertyId, userId: $userId) { id name type } }",
          variables,
          "assignLandlord",
        ),
      invalidatesTags: ["Properties", "Users"],
    }),
    requestAccess: builder.mutation<unknown, number>({
      queryFn: async (propertyId, api) =>
        requestGraphql(
          api,
          "mutation($propertyId: Int!) { requestPropertyAccess(propertyId: $propertyId) { id status } }",
          { propertyId },
          "requestPropertyAccess",
        ),
      invalidatesTags: ["Requests"],
    }),
    reviewAccess: builder.mutation<
      unknown,
      { requestId: number; decision: "approve" | "decline" }
    >({
      queryFn: async (variables, api) =>
        requestGraphql(
          api,
          "mutation($requestId: Int!, $decision: JoinRequestDecision!) { reviewPropertyAccess(requestId: $requestId, decision: $decision) { id status } }",
          variables,
          "reviewPropertyAccess",
        ),
      invalidatesTags: ["Requests", "Properties"],
    }),
    createTicket: builder.mutation<
      Ticket,
      { title: string; desc: string; buildingId: number; urgency: string }
    >({
      queryFn: async (input, api) =>
        requestGraphql(
          api,
          "mutation($input: CreateTicketDto!) { createTicket(input: $input) { id title status urgency } }",
          { input },
          "createTicket",
        ),
      invalidatesTags: ["Tickets"],
    }),
    updateTicket: builder.mutation<
      Ticket,
      {
        id: number;
        input: { status?: string; urgency?: string; allowComments?: boolean };
      }
    >({
      queryFn: async ({ id, input }, api) =>
        requestGraphql(
          api,
          "mutation($id: Int!, $input: UpdateTicketDto!) { updateTicket(id: $id, input: $input) { id status urgency allowComments } }",
          { id, input },
          "updateTicket",
        ),
      invalidatesTags: ["Tickets"],
    }),
    createComment: builder.mutation<
      Comment,
      { ticketId: number; text: string }
    >({
      queryFn: async ({ ticketId, text }, api) =>
        requestGraphql(
          api,
          "mutation($ticketId: Int!, $input: CreateCommentDto!) { createComment(ticketId: $ticketId, input: $input) { id text fromUser { id name } } }",
          { ticketId, input: { text } },
          "createComment",
        ),
      invalidatesTags: ["Comments"],
    }),
  }),
});

export const {
  useDeleteMyFaceProfileMutation,
  useEnrollMyFaceMutation,
  useAdminMetricsQuery,
  useAvailablePropertiesQuery,
  useAssignLandlordMutation,
  useCommentsQuery,
  useCreateCommentMutation,
  useCreatePropertyMutation,
  useCreateTicketMutation,
  useGoogleLoginMutation,
  useGoogleAccountLinkedQuery,
  useHasMyFaceProfileQuery,
  useJoinRequestsQuery,
  useLinkGoogleAccountMutation,
  useSendSupportMessageMutation,
  useLoginMutation,
  useLogoutMutation,
  useMeQuery,
  useMyJoinRequestsQuery,
  usePropertiesQuery,
  usePropertyQuery,
  useRegisterMutation,
  useRequestAccessMutation,
  useReviewAccessMutation,
  useTicketQuery,
  useTicketsQuery,
  useVerifyMyFaceMutation,
  useUpdatePropertyMutation,
  useUpdateTicketMutation,
  useUsersQuery,
} = graphqlApi;

async function requestGraphql<T>(
  api: BaseQueryApi,
  document: string,
  variables: Record<string, unknown>,
  field: string,
): Promise<{ data: NonNullable<T> } | { error: { message: string } }> {
  try {
    const response = await fetch(
      `${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/graphql`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        signal: api.signal,
        body: JSON.stringify({
          query: document,
          variables: serializeGraphqlEnums(variables),
        }),
      },
    );
    const payload = (await response.json()) as GraphqlPayload<
      Record<string, unknown>
    >;
    if (!response.ok || payload.errors?.length) {
      return {
        error: {
          message:
            payload.errors?.map((error) => error.message).join(" · ") ||
            `Request failed (${response.status}).`,
        },
      };
    }
    const data = payload.data?.[field];
    if (data === undefined || data === null) {
      return { error: { message: "The server returned an empty response." } };
    }
    return { data: normalizeGraphqlEnums(data) as NonNullable<T> };
  } catch {
    return {
      error: { message: "Cannot reach Renova. Check that the API is running." },
    };
  }
}

function normalizeGraphqlEnums(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeGraphqlEnums);
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => {
      if (
        ["type", "status", "urgency"].includes(key) &&
        typeof entry === "string"
      ) {
        return [key, entry.toLowerCase()];
      }
      return [key, normalizeGraphqlEnums(entry)];
    }),
  );
}

function serializeGraphqlEnums(value: unknown, key = ""): unknown {
  if (Array.isArray(value))
    return value.map((entry) => serializeGraphqlEnums(entry));
  if (!value || typeof value !== "object") {
    return ["type", "status", "urgency", "decision"].includes(key) &&
      typeof value === "string"
      ? value.toUpperCase()
      : value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([entryKey, entry]) => [
      entryKey,
      serializeGraphqlEnums(entry, entryKey),
    ]),
  );
}
