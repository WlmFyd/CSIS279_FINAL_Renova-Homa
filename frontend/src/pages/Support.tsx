import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Button, Card, Form } from "react-bootstrap";
import {
  useGoogleAccountLinkedQuery,
  useSendSupportMessageMutation,
} from "../app/graphqlApi";
import type { User } from "../types/models";
import { ErrorNotice, messageFrom, PageTitle } from "../components/shared";

export function SupportPage({
  user,
  onLinkGoogle,
}: {
  user: User;
  onLinkGoogle: () => void;
}) {
  const linkedQuery = useGoogleAccountLinkedQuery();
  const [sendMessage, sendState] = useSendSupportMessageMutation();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const linked = linkedQuery.data === true;
  const googleConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess(false);
    try {
      await sendMessage({
        subject: subject.trim(),
        message: message.trim(),
      }).unwrap();
      setSubject("");
      setMessage("");
      setSuccess(true);
    } catch {
      setSuccess(false);
    }
  }

  return (
    <>
      <PageTitle
        kicker="HELP & SUPPORT"
        title="How can we help?"
        description="Send a private message to the Renova admin team. Replies go to the email on your account."
      />
      {linkedQuery.error && <ErrorNotice error={linkedQuery.error} />}
      {success && (
        <Alert variant="success">
          Your message was sent to the admin team.
        </Alert>
      )}
      {sendState.error && (
        <Alert variant="danger">{messageFrom(sendState.error)}</Alert>
      )}
      {!linkedQuery.isLoading && !linkedQuery.error && !linked && (
        <Alert variant="warning" className="google-link-warning">
          <div>
            <strong>Link Google to contact support</strong>
            <p className="mb-0">
              Your Renova account needs a linked Google account before it can
              send messages.
            </p>
          </div>
          {googleConfigured ? (
            <Button variant="outline-dark" onClick={onLinkGoogle}>
              Link Google
            </Button>
          ) : (
            <small>Google linking is not configured for this app yet.</small>
          )}
        </Alert>
      )}
      <Card className="form-card support-card">
        <Card.Body>
          <div className="form-card-heading">
            <span className="form-icon">✉</span>
            <div>
              <h2>Message the admin team</h2>
              <p>
                Signed in as {user.name} · {user.email}
              </p>
            </div>
          </div>
          <Form onSubmit={(event) => void submit(event)}>
            <Form.Group className="mb-3">
              <Form.Label>Subject</Form.Label>
              <Form.Control
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                maxLength={120}
                minLength={3}
                required
                placeholder="What do you need help with?"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Message</Form.Label>
              <Form.Control
                as="textarea"
                rows={6}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={5000}
                minLength={10}
                required
                placeholder="Include details that will help us respond."
              />
            </Form.Group>
            <Button
              type="submit"
              disabled={!linked || linkedQuery.isLoading || sendState.isLoading}
            >
              {sendState.isLoading ? "Sending…" : "Send to support"}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </>
  );
}
