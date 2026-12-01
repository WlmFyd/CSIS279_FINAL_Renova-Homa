import { Badge, Button, Card, Col, Row, Spinner } from "react-bootstrap";
import {
  useAdminMetricsQuery,
  usePropertiesQuery,
  useTicketsQuery,
} from "../app/graphqlApi";
import type { Page } from "../components/shared";
import {
  EmptyState,
  ErrorNotice,
  label,
  Metric,
  PageTitle,
  QuickLink,
} from "../components/shared";
import type { User } from "../types/models";

export function Overview({
  user,
  navigate,
  openTicket,
}: {
  user: User;
  navigate: (page: Page) => void;
  openTicket: (id: number) => void;
}) {
  const ticketsQuery = useTicketsQuery();
  const propertyQuery = usePropertiesQuery();
  const isAdmin = user.type === "admin";
  const metricsQuery = useAdminMetricsQuery(undefined, { skip: !isAdmin });
  const tickets = ticketsQuery.data ?? [];
  const properties = propertyQuery.data ?? [];
  const openTickets = tickets.filter(
    (ticket) => ticket.status === "pending" || ticket.status === "in_progress",
  );
  const recentTickets = [...tickets].sort((a, b) => b.id - a.id).slice(0, 5);
  const loading =
    ticketsQuery.isLoading ||
    propertyQuery.isLoading ||
    (isAdmin && metricsQuery.isLoading);
  const error =
    ticketsQuery.error ||
    propertyQuery.error ||
    (isAdmin ? metricsQuery.error : null);
  const greeting = user.name.split(" ")[0];

  return (
    <>
      <PageTitle
        kicker="RENOVA · HOMA"
        title={`Good to see you, ${greeting}.`}
        description="Here’s what’s happening across your properties today."
        action={
          <Button
            className="primary-action"
            onClick={() => navigate("tickets")}
          >
            ＋ New work order
          </Button>
        }
      />
      <ErrorNotice error={error} />
      <section className="welcome-banner">
        <div>
          <span className="banner-kicker">
            <i /> PROPERTY CARE, IN ONE PLACE
          </span>
          <h2>
            Make every place
            <br />
            <em>work better.</em>
          </h2>
          <p>
            Stay on top of requests, keep people informed, and take care of the
            spaces that matter.
          </p>
          <Button variant="light" onClick={() => navigate("properties")}>
            Explore properties <span>→</span>
          </Button>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-orbit orbit-a" />
          <div className="art-orbit orbit-b" />
          <div className="art-home">
            <span />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <span className="art-spark">✳</span>
          <span className="art-chip">✦ Thoughtful care</span>
        </div>
      </section>
      {loading ? (
        <div className="inline-loading">
          <Spinner size="sm" /> Loading workspace data…
        </div>
      ) : (
        <>
          <Row className="g-3 metric-row">
            {isAdmin && metricsQuery.data ? (
              <>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="Properties"
                    value={metricsQuery.data.properties}
                    note="Across the workspace"
                    color="mint"
                  />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="Registered users"
                    value={metricsQuery.data.users}
                    note="Resident and landlord accounts"
                    color="blue"
                  />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="Open work orders"
                    value={metricsQuery.data.openTickets}
                    note="Requests in progress"
                    color="amber"
                  />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="Waiting for review"
                    value={metricsQuery.data.pendingRequests}
                    note="Property access requests"
                    color="rose"
                  />
                </Col>
              </>
            ) : (
              <>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="My properties"
                    value={properties.length}
                    note={
                      user.type === "manager"
                        ? "Assigned to your account"
                        : "Places you have joined"
                    }
                    color="mint"
                  />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="Open work orders"
                    value={openTickets.length}
                    note="Requests still in progress"
                    color="blue"
                  />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="Awaiting review"
                    value={
                      tickets.filter((ticket) => ticket.status === "pending")
                        .length
                    }
                    note="New requests to assess"
                    color="amber"
                  />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                  <Metric
                    title="Resolved"
                    value={
                      tickets.filter((ticket) => ticket.status === "resolved")
                        .length
                    }
                    note="Completed requests"
                    color="rose"
                  />
                </Col>
              </>
            )}
          </Row>
          <Row className="g-3 dashboard-lower">
            <Col xl={8}>
              <Card className="panel-card h-100">
                <Card.Header>
                  <div>
                    <span className="eyebrow">LATEST ACTIVITY</span>
                    <h2>Recent work orders</h2>
                    <p>Maintenance requests from your workspace</p>
                  </div>
                  <Button variant="link" onClick={() => navigate("tickets")}>
                    View all →
                  </Button>
                </Card.Header>
                <Card.Body className="p-0">
                  {recentTickets.length ? (
                    <div className="work-list">
                      {recentTickets.map((ticket) => (
                        <button
                          className="work-row"
                          key={ticket.id}
                          onClick={() => openTicket(ticket.id)}
                        >
                          <span
                            className={"work-symbol urgency-" + ticket.urgency}
                          >
                            {ticket.urgency === "critical" ? "!" : "•"}
                          </span>
                          <span className="work-info">
                            <strong>{ticket.title}</strong>
                            <small>
                              #{ticket.id} ·{" "}
                              {ticket.forBuilding?.name ?? "Property"} ·{" "}
                              {ticket.fromUser?.name ?? "Resident"}
                            </small>
                          </span>
                          <span className="work-badges">
                            <Badge
                              className={
                                "priority-label urgency-" + ticket.urgency
                              }
                            >
                              {label(ticket.urgency)}
                            </Badge>
                            <Badge
                              className={"status-badge status-" + ticket.status}
                            >
                              {label(ticket.status)}
                            </Badge>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState text="No work orders yet. New requests will show up here." />
                  )}
                </Card.Body>
                <Card.Footer>
                  {tickets.length} total work orders{" "}
                  <span>
                    {properties.length}{" "}
                    {properties.length === 1 ? "property" : "properties"}
                  </span>
                </Card.Footer>
              </Card>
            </Col>
            <Col xl={4}>
              <Card className="panel-card h-100 quick-panel">
                <Card.Header>
                  <div>
                    <span className="eyebrow">QUICK ACCESS</span>
                    <h2>Your workspace</h2>
                    <p>Pick up where you left off</p>
                  </div>
                </Card.Header>
                <Card.Body>
                  <QuickLink
                    icon="⌂"
                    title="Browse properties"
                    detail="Open your property list"
                    onClick={() => navigate("properties")}
                  />
                  <QuickLink
                    icon="▤"
                    title="Review work orders"
                    detail={`${openTickets.length} requests still open`}
                    onClick={() => navigate("tickets")}
                  />
                  {user.type !== "user" && (
                    <QuickLink
                      icon="◷"
                      title="Access wait list"
                      detail="Review resident applications"
                      onClick={() => navigate("requests")}
                    />
                  )}
                  {user.type === "admin" && (
                    <QuickLink
                      icon="♙"
                      title="Manage people"
                      detail="View users and assign landlords"
                      onClick={() => navigate("people")}
                    />
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </>
  );
}
