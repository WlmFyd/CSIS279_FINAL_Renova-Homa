import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Badge, Button, Card, Col, Form, Row } from "react-bootstrap";
import {
  useAvailablePropertiesQuery,
  useCreatePropertyMutation,
  useMyJoinRequestsQuery,
  usePropertiesQuery,
  usePropertyQuery,
  useRequestAccessMutation,
  useUpdatePropertyMutation,
} from "../app/graphqlApi";
import type { Building, User } from "../types/models";
import {
  EmptyState,
  ErrorNotice,
  label,
  LoadingInline,
  messageFrom,
  PageTitle,
} from "../components/shared";

export function PropertiesPage({
  user,
  onOpen,
  selectedId,
}: {
  user: User;
  onOpen: (id: number | null) => void;
  selectedId: number | null;
}) {
  const propertiesQuery = usePropertiesQuery();
  const availableQuery = useAvailablePropertiesQuery(undefined, {
    skip: user.type !== "user",
  });
  const requestsQuery = useMyJoinRequestsQuery(undefined, {
    skip: user.type !== "user",
  });
  const [requestAccess, requestState] = useRequestAccessMutation();
  const [createProperty, createState] = useCreatePropertyMutation();
  const [updateProperty, updateState] = useUpdatePropertyMutation();
  const [name, setName] = useState("");
  const [type, setType] = useState("residential");
  const [formError, setFormError] = useState("");
  const [editing, setEditing] = useState(false);
  const joined = propertiesQuery.data ?? [];
  const available = availableQuery.data ?? [];
  const selected = joined.find((property) => property.id === selectedId);
  const detailQuery = usePropertyQuery(selectedId ?? 0, {
    skip: selectedId === null,
  });
  const pendingByBuilding = new Map(
    (requestsQuery.data ?? []).map((request) => [
      request.building.id,
      request.status,
    ]),
  );
  const availableToJoin = available.filter(
    (property) => !joined.some((item) => item.id === property.id),
  );
  const saving = createState.isLoading || updateState.isLoading;

  async function saveProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    try {
      if (editing && selected)
        await updateProperty({
          id: selected.id,
          input: { name: name.trim(), type },
        }).unwrap();
      else await createProperty({ name: name.trim(), type }).unwrap();
      setName("");
      setEditing(false);
    } catch (error) {
      setFormError(messageFrom(error));
    }
  }

  if (selected)
    return (
      <PropertyDetail
        property={detailQuery.data ?? selected}
        user={user}
        onBack={() => {
          onOpen(null);
          setEditing(false);
        }}
        onEdit={() => {
          setName(selected.name);
          setType(selected.type);
          setEditing(true);
        }}
        editing={editing}
        saving={saving}
        onSave={saveProperty}
        name={name}
        setName={setName}
        type={type}
        setType={setType}
        error={
          formError || (detailQuery.error ? messageFrom(detailQuery.error) : "")
        }
      />
    );

  return (
    <>
      <PageTitle
        kicker="YOUR PLACES"
        title="Properties"
        description={
          user.type === "user"
            ? "Places you have joined, plus communities you can request to join."
            : user.type === "manager"
              ? "Properties assigned to your landlord account."
              : "Manage properties across the Renova workspace."
        }
        action={
          user.type === "admin" ? (
            <Button
              className="primary-action"
              onClick={() => {
                setEditing(false);
                setName("");
                setFormError("");
                document.getElementById("property-create-name")?.focus();
              }}
            >
              ＋ Add property
            </Button>
          ) : undefined
        }
      />
      {(propertiesQuery.error ||
        availableQuery.error ||
        requestsQuery.error ||
        requestState.error) && (
        <ErrorNotice
          error={
            propertiesQuery.error ||
            availableQuery.error ||
            requestsQuery.error ||
            requestState.error
          }
        />
      )}
      {user.type === "admin" && (
        <Card className="form-card mb-4">
          <Card.Body>
            <div className="form-card-heading">
              <span className="form-icon">＋</span>
              <div>
                <h2>Create a property</h2>
                <p>New properties can be assigned to landlords from People.</p>
              </div>
            </div>
            <Form onSubmit={(event) => void saveProperty(event)}>
              <Row className="g-2 align-items-end">
                <Col md={6}>
                  <Form.Label>Property name</Form.Label>
                  <Form.Control
                    id="property-create-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Cedar Residence"
                    minLength={2}
                    required
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>Property type</Form.Label>
                  <Form.Select
                    value={type}
                    onChange={(event) => setType(event.target.value)}
                  >
                    <option value="residential">Residential</option>
                    <option value="institutional">Institutional</option>
                    <option value="other">Other</option>
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Button
                    className="w-100"
                    type="submit"
                    disabled={saving || !name.trim()}
                  >
                    {saving ? "Saving…" : "Create property"}
                  </Button>
                </Col>
              </Row>
            </Form>
            {formError && (
              <Alert variant="danger" className="mt-3 mb-0">
                {formError}
              </Alert>
            )}
          </Card.Body>
        </Card>
      )}
      <div className="section-heading">
        <div>
          <h2>
            {user.type === "user" ? "Joined properties" : "Your properties"}
          </h2>
          <p>Select a property to open its workspace.</p>
        </div>
        <span className="result-count">{joined.length} total</span>
      </div>
      {propertiesQuery.isLoading ? (
        <LoadingInline />
      ) : joined.length ? (
        <Row className="g-3">
          {joined.map((property) => (
            <Col key={property.id} md={6} xl={4}>
              <PropertyCard
                property={property}
                onClick={() => onOpen(property.id)}
                showCount={user.type === "manager"}
              />
            </Col>
          ))}
        </Row>
      ) : (
        <EmptyState text="No properties are connected to your account yet." />
      )}
      {user.type === "user" && (
        <>
          <div className="section-heading join-heading">
            <div>
              <h2>Find a property</h2>
              <p>Send a request to join a property community.</p>
            </div>
          </div>
          {availableQuery.isLoading ? (
            <LoadingInline />
          ) : availableToJoin.length ? (
            <Row className="g-3">
              {availableToJoin.map((property) => (
                <Col key={property.id} md={6} xl={4}>
                  <PropertyCard
                    property={property}
                    onClick={() => {
                      const status = pendingByBuilding.get(property.id);
                      if (status === "pending") return;
                      void requestAccess(property.id);
                    }}
                    actionLabel={
                      pendingByBuilding.get(property.id) === "pending"
                        ? "Request pending"
                        : pendingByBuilding.get(property.id) === "declined"
                          ? "Request again"
                          : "Request to join"
                    }
                    disabled={
                      requestState.isLoading ||
                      pendingByBuilding.get(property.id) === "pending"
                    }
                    status={pendingByBuilding.get(property.id)}
                  />
                </Col>
              ))}
            </Row>
          ) : (
            <p className="muted">No other properties are open for requests.</p>
          )}
        </>
      )}
    </>
  );
}

export function PropertyCard({
  property,
  onClick,
  showCount,
  actionLabel,
  disabled,
  status,
}: {
  property: Building;
  onClick: () => void;
  showCount?: boolean;
  actionLabel?: string;
  disabled?: boolean;
  status?: string;
}) {
  return (
    <Card className="property-card">
      <Card.Body>
        <div className="property-card-top">
          <span className="property-icon">⌂</span>
          <Badge className={"type-badge type-" + property.type}>
            {label(property.type)}
          </Badge>
        </div>
        <h3>{property.name}</h3>
        <p>
          Property #{property.id} · {label(property.type)} community
        </p>
        <div className="property-card-footer">
          {actionLabel ? (
            <Button
              size="sm"
              variant={
                status === "pending" ? "outline-secondary" : "outline-primary"
              }
              disabled={disabled}
              onClick={onClick}
            >
              {actionLabel}
            </Button>
          ) : (
            <Button variant="link" onClick={onClick}>
              Open property →
            </Button>
          )}
          {showCount && <span>Manage work orders</span>}
        </div>
      </Card.Body>
    </Card>
  );
}

export function PropertyDetail({
  property,
  user,
  onBack,
  onEdit,
  editing,
  saving,
  onSave,
  name,
  setName,
  type,
  setType,
  error,
}: {
  property: Building;
  user: User;
  onBack: () => void;
  onEdit: () => void;
  editing: boolean;
  saving: boolean;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  name: string;
  setName: (value: string) => void;
  type: string;
  setType: (value: string) => void;
  error: string;
}) {
  return (
    <>
      <Button variant="link" className="back-link" onClick={onBack}>
        ← All properties
      </Button>
      <PageTitle
        kicker={"PROPERTY #" + property.id}
        title={property.name}
        description={`${label(property.type)} property · Maintenance workspace`}
        action={
          user.type === "manager" || user.type === "admin" ? (
            <Button variant="outline-primary" onClick={onEdit}>
              Edit property
            </Button>
          ) : undefined
        }
      />
      {error && <Alert variant="danger">{error}</Alert>}
      <Row className="g-3">
        <Col lg={8}>
          <Card className="panel-card property-overview-card">
            <Card.Body>
              <span className="property-icon large">⌂</span>
              <div>
                <span className="eyebrow">PROPERTY OVERVIEW</span>
                <h2>{property.name}</h2>
                <p>
                  This is your property workspace. Use Work orders to review
                  maintenance and share updates.
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {user.type === "manager" && (
          <Col lg={4}>
            <Card className="metric-card property-ticket-metric">
              <Card.Body>
                <div className="metric-top">
                  <span>Property work orders</span>
                  <i className="metric-mark blue" />
                </div>
                <strong>{property.ticketCount ?? 0}</strong>
                <small>Requests for this property</small>
              </Card.Body>
            </Card>
          </Col>
        )}
      </Row>
      {editing && (
        <Card className="form-card mt-3">
          <Card.Body>
            <h2>Edit property details</h2>
            <Form onSubmit={onSave}>
              <Row className="g-2 align-items-end">
                <Col md={6}>
                  <Form.Label>Name</Form.Label>
                  <Form.Control
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>Type</Form.Label>
                  <Form.Select
                    value={type}
                    onChange={(event) => setType(event.target.value)}
                  >
                    <option value="residential">Residential</option>
                    <option value="institutional">Institutional</option>
                    <option value="other">Other</option>
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Button
                    className="w-100"
                    disabled={saving || !name.trim()}
                    type="submit"
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </Col>
              </Row>
            </Form>
          </Card.Body>
        </Card>
      )}
    </>
  );
}
