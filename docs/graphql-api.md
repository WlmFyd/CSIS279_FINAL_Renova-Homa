# GraphQL API guide

The API is served at `/graphql`. Development builds expose GraphiQL and generate the code-first schema in `backend/src/schema.gql` when the server starts. All application data requests from the React frontend use GraphQL POST requests with credentials enabled.

## Authentication

The session is an HTTP-only `renova_session` cookie. The browser sends it automatically; JavaScript never reads or stores the JWT.

```graphql
mutation SignIn($email: String!, $password: String!) {
  login(email: $email, password: $password) {
    id
    name
    email
    type
  }
}

mutation Register($input: RegisterInput!) {
  register(input: $input) {
    id
    name
    email
    type
  }
}

mutation GoogleSignIn($credential: String!) {
  googleLogin(credential: $credential) {
    id
    name
    email
    type
  }
}

mutation ConnectGoogle($credential: String!) {
  linkGoogleAccount(credential: $credential) {
    id
    name
    email
    type
  }
}

query CurrentUser {
  me {
    id
    name
    email
    type
  }
}

query GoogleLinked {
  googleAccountLinked
}

mutation SignOut {
  logout
}

mutation ContactSupport($input: SupportInput!) {
  sendSupportMessage(input: $input)
}

mutation EnrollFace($input: FaceProfileInput!) {
  enrollMyFace(input: $input)
}

mutation VerifyFace($input: FaceProfileInput!) {
  verifyMyFace(input: $input) {
    matched
    similarity
  }
}
```

Google ID tokens are verified by `google-auth-library` on the server, including audience and verified-email checks. `user_identities` stores the provider and stable Google subject. The administrator email allowlist is configured only on the server.

## Main operations

| Operation                                                              | Required role        | Behavior                                                                                                      |
| ---------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `properties`                                                           | Any signed-in user   | Admins see all properties, landlords their assigned properties, and residents joined properties.              |
| `availableProperties`                                                  | Any signed-in user   | Property names/types available for resident join requests.                                                    |
| `property(id)`                                                         | Any signed-in user   | Requires membership/assignment for residents/landlords. Landlord responses include `ticketCount`.             |
| `requestPropertyAccess(propertyId)`                                    | Resident             | Creates or reopens that resident’s join request.                                                              |
| `myPropertyJoinRequests`                                               | Any signed-in user   | Returns only the signed-in user’s own join requests.                                                          |
| `propertyJoinRequests`                                                 | Landlord or admin    | Landlords see pending requests for assigned properties; admins see all pending requests.                      |
| `reviewPropertyAccess(requestId, decision)`                            | Landlord or admin    | Landlords can decide for their assigned properties; admins can decide for any property.                       |
| `createProperty(input)`                                                | Admin                | Creates a property.                                                                                           |
| `updateProperty(id, input)`                                            | Landlord or admin    | Landlords can update only assigned properties.                                                                |
| `assignLandlord(propertyId, userId)`                                   | Admin                | Promotes a resident account to landlord and assigns it to the property.                                       |
| `adminMetrics` and `users`                                             | Admin                | Platform metrics and registered-user list.                                                                    |
| `tickets`, `ticket(id)`                                                | Signed-in user       | Server filters results to platform-admin access, assigned landlord properties, or joined resident properties. |
| `createTicket(input)`                                                  | Signed-in user       | Residents create requests for joined properties; landlords for assigned properties; admins anywhere.          |
| `updateTicket(id, input)`                                              | Owner/landlord/admin | Residents may edit their own pending requests; assigned landlords and admins can update workflow fields.      |
| `commentsForTicket`, `createComment`, `updateComment`, `deleteComment` | Ticket access        | Every operation checks access to the associated work order.                                                   |
| `googleAccountLinked`                                                | Signed-in user       | Indicates whether this account has a linked Google identity.                                                 |
| `sendSupportMessage(input)`                                          | Resident or landlord | Sends email to `SUPPORT_EMAIL`; requires a linked Google identity and configured SMTP credentials.            |
| `hasMyFaceProfile`, `enrollMyFace`, `verifyMyFace`, `deleteMyFaceProfile` | Signed-in user | Manage and match only that user's opt-in face descriptor; images remain browser-side. |

GraphQL enum input values use schema names (for example, `IN_PROGRESS`, `CRITICAL`, and `APPROVE`). The web client converts these from the lowercase UI values. Enum responses are converted to lowercase for UI state.

## Error behavior

GraphQL errors include a message and HTTP status in the error extensions. Expected cases use Nest exceptions: unauthenticated requests return an unauthorized error, role/ownership failures return forbidden, missing records return not found, invalid transitions/duplicates return conflict, and input validation errors describe the invalid fields. The React client displays API messages near the affected form or page and retains the rest of the workspace.

Do not expose GraphiQL in production. The app disables it when `NODE_ENV=production`.
