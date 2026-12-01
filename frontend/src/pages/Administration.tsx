import { useState } from "react";
import type { FormEvent } from "react";
import { Badge, Button, Card, Col, Form, Row, Table } from "react-bootstrap";
import {
  useAssignLandlordMutation,
  useJoinRequestsQuery,
  useReviewAccessMutation,
  usePropertiesQuery,
  useUsersQuery,
} from "../app/graphqlApi";
import {
  EmptyState,
  ErrorNotice,
  LoadingInline,
  messageFrom,
  PageTitle,
  roleLabel,
  SearchableSelect,
} from "../components/shared";

export function WaitListPage() {
  const query = useJoinRequestsQuery();
  const [review, reviewState] = useReviewAccessMutation();
  const [error, setError] = useState("");
  async function decide(requestId: number, decision: "approve" | "decline") {
    setError("");
    try {
      await review({ requestId, decision }).unwrap();
    } catch (error) {
      setError(messageFrom(error));
    }
  }
  const requests = query.data ?? [];
  return (
    <>
      <PageTitle
        kicker="PROPERTY ACCESS"
        title="Wait list"
        description="Review residents asking to join your properties."
      />
      <ErrorNotice error={error || query.error} />
      {query.isLoading ? (
        <LoadingInline />
      ) : requests.length ? (
        <Card className="panel-card">
          <div className="table-responsive">
            <Table className="renova-table mb-0">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Property</th>
                  <th>Requested</th>
                  <th className="text-end">Decision</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong>{request.user.name}</strong>
                      <small className="table-subtext">
                        {request.user.email}
                      </small>
                    </td>
                    <td>{request.building.name}</td>
                    <td>{new Date(request.createdAt).toLocaleDateString()}</td>
                    <td className="text-end">
                      <div className="decision-actions">
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          disabled={reviewState.isLoading}
                          onClick={() => void decide(request.id, "decline")}
                        >
                          Decline
                        </Button>
                        <Button
                          size="sm"
                          className="approve-button"
                          disabled={reviewState.isLoading}
                          onClick={() => void decide(request.id, "approve")}
                        >
                          Approve
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      ) : (
        <EmptyState text="There are no pending property requests." />
      )}
    </>
  );
}

export function PeoplePage() {
  const usersQuery = useUsersQuery();
  const propertiesQuery = usePropertiesQuery();
  const [assign, assignState] = useAssignLandlordMutation();
  const [propertyId, setPropertyId] = useState(0);
  const [userId, setUserId] = useState(0);
  const [error, setError] = useState("");
  const users = usersQuery.data ?? [];
  const properties = propertiesQuery.data ?? [];
  const assignableUsers = users.filter((person) => person.type !== "admin");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await assign({ propertyId, userId }).unwrap();
    } catch (error) {
      setError(messageFrom(error));
    }
  }
  return (
    <>
      <PageTitle
        kicker="ADMINISTRATION"
        title="People"
        description="Review registered accounts and assign property landlords."
      />
      <ErrorNotice error={error || usersQuery.error || propertiesQuery.error} />
      <Card className="form-card mb-4">
        <Card.Body>
          <div className="form-card-heading">
            <span className="form-icon">♙</span>
            <div>
              <h2>Assign a landlord</h2>
              <p>Only administrators can assign a property manager.</p>
            </div>
          </div>
          <Form onSubmit={(event) => void submit(event)}>
            <Row className="g-2 align-items-end">
              <Col md={5}>
                <Form.Label>Property</Form.Label>
                <SearchableSelect
                  options={properties.map((property) => ({
                    value: property.id,
                    label: property.name,
                    detail: `Property #${property.id} · ${property.type}`,
                  }))}
                  value={propertyId || null}
                  onChange={(id) => setPropertyId(id ?? 0)}
                  placeholder="Search properties…"
                  ariaLabel="Search properties"
                  disabled={propertiesQuery.isLoading}
                />
              </Col>
              <Col md={5}>
                <Form.Label>Landlord account</Form.Label>
                <SearchableSelect
                  options={assignableUsers.map((person) => ({
                    value: person.id,
                    label: person.name,
                    detail: `${person.email} · ${roleLabel(person.type)}`,
                  }))}
                  value={userId || null}
                  onChange={(id) => setUserId(id ?? 0)}
                  placeholder="Search residents…"
                  ariaLabel="Search residents and landlords"
                  disabled={usersQuery.isLoading}
                />
              </Col>
              <Col md={2}>
                <Button
                  className="w-100"
                  type="submit"
                  disabled={assignState.isLoading || !propertyId || !userId}
                >
                  {assignState.isLoading ? "Assigning…" : "Assign"}
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>
      <div className="section-heading">
        <div>
          <h2>Registered accounts</h2>
          <p>Role assignments apply across the platform.</p>
        </div>
        <span className="result-count">{users.length} people</span>
      </div>
      {usersQuery.isLoading ? (
        <LoadingInline />
      ) : users.length ? (
        <Card className="panel-card">
          <div className="table-responsive">
            <Table className="renova-table mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((person) => (
                  <tr key={person.id}>
                    <td>
                      <span className="person-name">
                        <span className="person-avatar">
                          {person.name.slice(0, 1)}
                        </span>
                        {person.name}
                      </span>
                    </td>
                    <td>{person.email}</td>
                    <td>
                      <Badge className={"role-badge role-" + person.type}>
                        {roleLabel(person.type)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      ) : (
        <EmptyState text="No accounts have registered yet." />
      )}
    </>
  );
}
