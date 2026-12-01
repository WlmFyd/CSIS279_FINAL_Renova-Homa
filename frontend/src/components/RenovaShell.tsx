import { lazy, Suspense, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { Alert, Button, Modal, Nav, Offcanvas } from "react-bootstrap";
import { useAppDispatch } from "../app/hooks";
import {
  graphqlApi,
  useLinkGoogleAccountMutation,
  useLogoutMutation,
} from "../app/graphqlApi";
import type { User } from "../types/models";
import { messageFrom, roleLabel } from "./shared";
import type { Page } from "./shared";
import { Overview } from "../pages/Overview";
import { PropertiesPage } from "../pages/Properties";
import { TicketsPage, TicketDetails } from "../pages/Tickets";
import { PeoplePage, WaitListPage } from "../pages/Administration";
import { SupportPage } from "../pages/Support";
const FaceRecognitionPage = lazy(() =>
  import("../pages/FaceRecognition").then((module) => ({
    default: module.FaceRecognitionPage,
  })),
);

export function Workspace({ user }: { user: User }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const selectedTicketId =
    Number(location.pathname.match(/^\/tickets\/(\d+)/)?.[1]) || null;
  const selectedPropertyId =
    Number(location.pathname.match(/^\/properties\/(\d+)/)?.[1]) || null;
  const page: Page = selectedTicketId
    ? "tickets"
    : selectedPropertyId
      ? "properties"
      : (({
          "/": "overview",
          "/properties": "properties",
          "/tickets": "tickets",
          "/waitlist": "requests",
          "/people": "people",
          "/support": "support",
          "/face": "face",
        }[location.pathname.replace(/\/$/, "")] ?? "overview") as Page);
  const changePage = (nextPage: Page) => {
    const pathByPage: Record<Page, string> = {
      overview: "/",
      properties: "/properties",
      tickets: "/tickets",
      requests: "/waitlist",
      people: "/people",
      support: "/support",
      face: "/face",
    };
    setMobileNavOpen(false);
    navigate(pathByPage[nextPage]);
  };
  const openTicket = (id: number) => navigate(`/tickets/${id}`);
  const openProperty = (id: number | null) =>
    navigate(id ? `/properties/${id}` : "/properties");
  const [logout] = useLogoutMutation();
  const [linkGoogle] = useLinkGoogleAccountMutation();
  const [accountNotice, setAccountNotice] = useState("");
  const [accountError, setAccountError] = useState("");
  const [showGoogleLink, setShowGoogleLink] = useState(false);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const navigation: Array<{
    key: Page;
    name: string;
    icon: string;
    roles: User["type"][];
  }> = [
    {
      key: "overview",
      name: "Overview",
      icon: "▦",
      roles: ["user", "manager", "admin"],
    },
    {
      key: "properties",
      name: "Properties",
      icon: "⌂",
      roles: ["user", "manager", "admin"],
    },
    {
      key: "tickets",
      name: "Work orders",
      icon: "▤",
      roles: ["user", "manager", "admin"],
    },
    {
      key: "requests",
      name: "Wait list",
      icon: "◷",
      roles: ["manager", "admin"],
    },
    { key: "people", name: "People", icon: "♙", roles: ["admin"] },
    { key: "support", name: "Support", icon: "✉", roles: ["user", "manager"] },
    {
      key: "face",
      name: "Face recognition",
      icon: "◎",
      roles: ["user", "manager", "admin"],
    },
  ];

  function signOut() {
    void logout()
      .unwrap()
      .then(() => dispatch(graphqlApi.util.resetApiState()))
      .catch((error) => setAccountError(messageFrom(error)));
  }

  const heading = selectedTicketId
    ? "Work order details"
    : (navigation.find((item) => item.key === page)?.name ?? "Overview");
  const canOpenPage =
    navigation.find((item) => item.key === page)?.roles.includes(user.type) ??
    false;
  return (
    <div className="workspace">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            changePage("overview");
          }}
        >
          <span className="brand-mark">R</span>
          <span>
            renova<span className="brand-dot">.</span>
            <small>HOMA WORKSPACE</small>
          </span>
        </a>
        <span className="nav-caption">WORKSPACE</span>
        <WorkspaceNav
          items={navigation}
          user={user}
          page={page}
          onSelect={changePage}
        />
        <div className="sidebar-bottom">
          <div className="workspace-card">
            <span className="workspace-symbol">✳</span>
            <span>
              <strong>Renova Homa</strong>
              <small>Property operations</small>
            </span>
          </div>
          <div className="system-status">
            <i /> Property operations
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <Button
            className="mobile-menu-toggle"
            variant="outline-secondary"
            aria-label="Open navigation"
            onClick={() => setMobileNavOpen(true)}
          >
            ☰
          </Button>
          <div className="crumb">
            <span>Workspace</span>
            <b>/</b>
            <strong>{heading}</strong>
          </div>
          <div className="profile-menu">
            <span className="profile-avatar">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="profile-copy">
              <strong>{user.name}</strong>
              <small>{roleLabel(user.type)}</small>
            </span>
            {googleClientId && (
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => setShowGoogleLink(true)}
              >
                Link Google
              </Button>
            )}
            <Button variant="outline-secondary" size="sm" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </header>
        <main className="page-content">
          {accountNotice && (
            <Alert
              variant="success"
              dismissible
              onClose={() => setAccountNotice("")}
            >
              {accountNotice}
            </Alert>
          )}
          {accountError && (
            <Alert
              variant="danger"
              dismissible
              onClose={() => setAccountError("")}
            >
              {accountError}
            </Alert>
          )}
          {!canOpenPage ? (
            <Alert variant="warning">
              You don’t have access to this part of the workspace.
            </Alert>
          ) : selectedTicketId ? (
            <TicketDetails
              ticketId={selectedTicketId}
              user={user}
              onBack={() => changePage("tickets")}
            />
          ) : (
            <>
              {page === "overview" && (
                <Overview
                  user={user}
                  navigate={changePage}
                  openTicket={openTicket}
                />
              )}
              {page === "properties" && (
                <PropertiesPage
                  user={user}
                  onOpen={openProperty}
                  selectedId={selectedPropertyId}
                />
              )}
              {page === "tickets" && (
                <TicketsPage user={user} onOpen={openTicket} />
              )}
              {page === "requests" && <WaitListPage />}
              {page === "people" && <PeoplePage />}
              {page === "support" && (
                <SupportPage
                  user={user}
                  onLinkGoogle={() => setShowGoogleLink(true)}
                />
              )}
              {page === "face" && (
                <Suspense
                  fallback={
                    <div className="inline-loading">
                      Loading face recognition…
                    </div>
                  }
                >
                  <FaceRecognitionPage user={user} />
                </Suspense>
              )}
            </>
          )}
        </main>
      </div>
      <Offcanvas
        show={mobileNavOpen}
        onHide={() => setMobileNavOpen(false)}
        placement="start"
        className="mobile-nav-panel"
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>
            <span className="brand-mark">R</span> renova
            <span className="brand-dot">.</span>
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <span className="nav-caption">WORKSPACE</span>
          <WorkspaceNav
            items={navigation}
            user={user}
            page={page}
            onSelect={changePage}
          />
          <div className="mobile-nav-footer">
            Renova Homa · Property operations
          </div>
        </Offcanvas.Body>
      </Offcanvas>
      <Modal
        show={showGoogleLink}
        onHide={() => setShowGoogleLink(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Connect Google</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="muted">
            Connect a Google account to make it another secure way to sign in to
            this Renova account.
          </p>
          <div className="google-button">
            <GoogleLogin
              onSuccess={(credential) => {
                if (credential.credential)
                  void linkGoogle(credential.credential)
                    .unwrap()
                    .then(() => {
                      setAccountNotice("Google is connected to this account.");
                      setAccountError("");
                      setShowGoogleLink(false);
                    })
                    .catch((error) => {
                      setAccountError(messageFrom(error));
                      setAccountNotice("");
                    });
              }}
              onError={() =>
                setAccountError(
                  "Google account linking could not be completed.",
                )
              }
            />
          </div>
        </Modal.Body>
      </Modal>
    </div>
  );
}

function WorkspaceNav({
  items,
  user,
  page,
  onSelect,
}: {
  items: Array<{
    key: Page;
    name: string;
    icon: string;
    roles: User["type"][];
  }>;
  user: User;
  page: Page;
  onSelect: (page: Page) => void;
}) {
  return (
    <Nav className="side-nav" activeKey={page}>
      {items
        .filter((item) => item.roles.includes(user.type))
        .map((item) => (
          <Nav.Link
            key={item.key}
            active={page === item.key}
            onClick={() => onSelect(item.key)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.name}
            {item.key === "requests" && <span className="nav-badge">•</span>}
          </Nav.Link>
        ))}
    </Nav>
  );
}
