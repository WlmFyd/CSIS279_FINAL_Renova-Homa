import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  Row,
  Table,
} from "react-bootstrap";
import {
  useCommentsQuery,
  useCreateCommentMutation,
  useCreateTicketMutation,
  usePropertiesQuery,
  useTicketQuery,
  useTicketsQuery,
  useUpdateTicketMutation,
} from "../app/graphqlApi";
import type { Ticket, User } from "../types/models";
import {
  EmptyState,
  ErrorNotice,
  label,
  LoadingInline,
  messageFrom,
  PageTitle,
  SearchableSelect,
} from "../components/shared";

export function TicketsPage({
  user,
  onOpen,
}: {
  user: User;
  onOpen: (id: number) => void;
}) {
  const ticketsQuery = useTicketsQuery();
  const propertiesQuery = usePropertiesQuery();
  const [createTicket, createState] = useCreateTicketMutation();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [buildingId, setBuildingId] = useState(0);
  const [urgency, setUrgency] = useState("medium");
  const [error, setError] = useState("");
  const properties = propertiesQuery.data ?? [];
  const tickets = ticketsQuery.data ?? [];
  const canManage = user.type === "admin" || user.type === "manager";
  const [filter, setFilter] = useState("all");
  const visible = useMemo(
    () =>
      tickets.filter((ticket) => filter === "all" || ticket.status === filter),
    [tickets, filter],
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await createTicket({
        title: title.trim(),
        desc: desc.trim(),
        buildingId: buildingId || properties[0]?.id,
        urgency,
      }).unwrap();
      setTitle("");
      setDesc("");
    } catch (error) {
      setError(messageFrom(error));
    }
  }

  return (
    <>
      <PageTitle
        kicker="MAINTENANCE"
        title="Work orders"
        description="Report a repair or follow the progress of requests in your properties."
      />
      {error && <Alert variant="danger">{error}</Alert>}
      {properties.length > 0 && (
        <Card className="form-card mb-4">
          <Card.Body>
            <div className="form-card-heading">
              <span className="form-icon">＋</span>
              <div>
                <h2>Submit a work order</h2>
                <p>Give the property team enough detail to get started.</p>
              </div>
            </div>
            <Form onSubmit={(event) => void submit(event)}>
              <Row className="g-3">
                <Col lg={5}>
                  <Form.Label>Short title</Form.Label>
                  <Form.Control
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={160}
                    placeholder="e.g. Leak under kitchen sink"
                    required
                  />
                </Col>
                <Col sm={6} lg={3}>
                  <Form.Label>Property</Form.Label>
                  <SearchableSelect
                    options={properties.map((property) => ({
                      value: property.id,
                      label: property.name,
                      detail: property.type,
                    }))}
                    value={buildingId || properties[0]?.id || null}
                    onChange={(id) => setBuildingId(id ?? 0)}
                    placeholder="Search properties…"
                    ariaLabel="Search properties for this work order"
                    disabled={
                      propertiesQuery.isLoading || properties.length === 0
                    }
                  />
                </Col>
                <Col sm={6} lg={2}>
                  <Form.Label>Urgency</Form.Label>
                  <Form.Select
                    value={urgency}
                    onChange={(event) => setUrgency(event.target.value)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </Form.Select>
                </Col>
                <Col lg={2} className="d-flex align-items-end">
                  <Button
                    className="w-100"
                    type="submit"
                    disabled={
                      createState.isLoading || !title.trim() || !desc.trim()
                    }
                  >
                    {createState.isLoading ? "Sending…" : "Submit"}
                  </Button>
                </Col>
                <Col xs={12}>
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={desc}
                    onChange={(event) => setDesc(event.target.value)}
                    placeholder="Describe what happened and where."
                    required
                  />
                </Col>
              </Row>
            </Form>
          </Card.Body>
        </Card>
      )}
      <div className="section-heading">
        <div>
          <h2>Request list</h2>
          <p>
            {canManage
              ? "Review and update work reported across your assigned properties."
              : "Your maintenance requests and their current status."}
          </p>
        </div>
        <Form.Select
          className="filter-select"
          aria-label="Filter status"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </Form.Select>
      </div>
      {(ticketsQuery.error || propertiesQuery.error) && (
        <ErrorNotice error={ticketsQuery.error || propertiesQuery.error} />
      )}
      {ticketsQuery.isLoading ? (
        <LoadingInline />
      ) : visible.length ? (
        <Card className="panel-card">
          <div className="table-responsive">
            <Table className="renova-table mb-0" hover>
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Property</th>
                  <th>Reported by</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((ticket) => (
                  <TicketRow
                    key={ticket.id}
                    ticket={ticket}
                    canManage={canManage}
                    onOpen={onOpen}
                  />
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      ) : (
        <EmptyState text="No work orders match this view." />
      )}
    </>
  );
}

export function TicketRow({
  ticket,
  canManage,
  onOpen,
}: {
  ticket: Ticket;
  canManage: boolean;
  onOpen: (id: number) => void;
}) {
  const [updateTicket, updateState] = useUpdateTicketMutation();
  return (
    <tr>
      <td>
        <button className="table-link" onClick={() => onOpen(ticket.id)}>
          <strong>{ticket.title}</strong>
          <small>#{ticket.id}</small>
        </button>
      </td>
      <td>{ticket.forBuilding?.name ?? "Property"}</td>
      <td>{ticket.fromUser?.name ?? "Resident"}</td>
      <td>
        <span className={"priority-label urgency-" + ticket.urgency}>
          {label(ticket.urgency)}
        </span>
      </td>
      <td>
        {canManage ? (
          <div>
            <Form.Select
              size="sm"
              className="status-select"
              value={ticket.status}
              disabled={updateState.isLoading}
              onChange={(event) =>
                void updateTicket({
                  id: ticket.id,
                  input: { status: event.target.value },
                })
              }
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
              <option value="rejected">Rejected</option>
            </Form.Select>
            {updateState.error && (
              <small className="text-danger">
                {messageFrom(updateState.error)}
              </small>
            )}
          </div>
        ) : (
          <Badge className={"status-badge status-" + ticket.status}>
            {label(ticket.status)}
          </Badge>
        )}
      </td>
      <td>
        <Button variant="link" onClick={() => onOpen(ticket.id)}>
          Open →
        </Button>
      </td>
    </tr>
  );
}

export function TicketDetails({
  ticketId,
  user,
  onBack,
}: {
  ticketId: number;
  user: User;
  onBack: () => void;
}) {
  const ticketQuery = useTicketQuery(ticketId);
  const commentsQuery = useCommentsQuery(ticketId);
  const [createComment, commentState] = useCreateCommentMutation();
  const [updateTicket, updateState] = useUpdateTicketMutation();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const ticket = ticketQuery.data;

  async function comment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await createComment({ ticketId, text: text.trim() }).unwrap();
      setText("");
    } catch (error) {
      setError(messageFrom(error));
    }
  }

  if (ticketQuery.isLoading) return <LoadingInline />;
  if (!ticket)
    return (
      <>
        <Button variant="link" onClick={onBack}>
          ← Work orders
        </Button>
        <ErrorNotice error={ticketQuery.error || "Work order not found."} />
      </>
    );
  const canManage = user.type === "admin" || user.type === "manager";
  return (
    <>
      <Button variant="link" className="back-link" onClick={onBack}>
        ← Work orders
      </Button>
      <PageTitle
        kicker={`WORK ORDER #${ticket.id}`}
        title={ticket.title}
        description={`${ticket.forBuilding?.name ?? "Property"} · Reported by ${ticket.fromUser?.name ?? "resident"}`}
      />
      {(error || commentsQuery.error || updateState.error) && (
        <ErrorNotice
          error={error || commentsQuery.error || updateState.error}
        />
      )}
      <Row className="g-3">
        <Col xl={8}>
          <Card className="panel-card mb-3">
            <Card.Body className="ticket-description">
              <span className="eyebrow">DESCRIPTION</span>
              <p>{ticket.desc}</p>
            </Card.Body>
          </Card>
          <Card className="panel-card">
            <Card.Header>
              <div>
                <span className="eyebrow">CONVERSATION</span>
                <h2>Updates and comments</h2>
              </div>
              <Badge bg="light" text="dark">
                {commentsQuery.data?.length ?? 0}
              </Badge>
            </Card.Header>
            <Card.Body>
              {commentsQuery.data?.length ? (
                <div className="comment-list">
                  {commentsQuery.data.map((comment) => (
                    <div className="comment-item" key={comment.id}>
                      <span className="comment-avatar">
                        {comment.fromUser.name.slice(0, 1)}
                      </span>
                      <div>
                        <strong>{comment.fromUser.name}</strong>
                        <p>{comment.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">
                  No updates here yet. Start the conversation below.
                </p>
              )}
              {ticket.allowComments ? (
                <Form
                  className="comment-form"
                  onSubmit={(event) => void comment(event)}
                >
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    minLength={2}
                    placeholder="Share an update or ask a question…"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={commentState.isLoading || !text.trim()}
                  >
                    {commentState.isLoading ? "Posting…" : "Post update"}
                  </Button>
                </Form>
              ) : (
                <p className="muted mb-0">
                  Comments are turned off for this request.
                </p>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col xl={4}>
          <Card className="panel-card controls-card">
            <Card.Body>
              <span className="eyebrow">REQUEST DETAILS</span>
              <h2>Current status</h2>
              <Badge className={"status-badge status-" + ticket.status}>
                {label(ticket.status)}
              </Badge>
              <p className="request-property">{ticket.forBuilding?.name}</p>
              <div className="request-detail-row">
                <span>Urgency</span>
                <strong className={"priority-label urgency-" + ticket.urgency}>
                  {label(ticket.urgency)}
                </strong>
              </div>
              {canManage && (
                <>
                  <hr />
                  <Form.Label>Update status</Form.Label>
                  <Form.Select
                    value={ticket.status}
                    disabled={updateState.isLoading}
                    onChange={(event) =>
                      void updateTicket({
                        id: ticket.id,
                        input: { status: event.target.value },
                      })
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </Form.Select>
                  <Form.Label className="mt-3">Update urgency</Form.Label>
                  <Form.Select
                    value={ticket.urgency}
                    disabled={updateState.isLoading}
                    onChange={(event) =>
                      void updateTicket({
                        id: ticket.id,
                        input: { urgency: event.target.value },
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </Form.Select>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );
}
