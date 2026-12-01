import { useState } from "react";
import type { FormEvent } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Alert, Button, Form, Spinner } from "react-bootstrap";
import {
  useGoogleLoginMutation,
  useLoginMutation,
  useMeQuery,
  useRegisterMutation,
} from "../app/graphqlApi";
import { messageFrom } from "./shared";
import { Workspace } from "./RenovaShell";

export function SessionGate() {
  const { data: user, isLoading, isFetching, error } = useMeQuery();
  if (isLoading || isFetching) return <FullPageLoading />;
  if (user) return <Workspace user={user} />;
  const sessionError = error ? messageFrom(error) : "";
  return (
    <SignInScreen
      sessionError={
        sessionError === "Please sign in to continue." ? "" : sessionError
      }
    />
  );
}

export function FullPageLoading() {
  return (
    <div className="renova-loading">
      <Spinner animation="border" />
      <span>Opening your workspace…</span>
    </div>
  );
}

export function SignInScreen({ sessionError }: { sessionError: string }) {
  const [registerMode, setRegisterMode] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [login, loginState] = useLoginMutation();
  const [register, registerState] = useRegisterMutation();
  const [googleLogin] = useGoogleLoginMutation();
  const busy = loginState.isLoading || registerState.isLoading;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    try {
      if (registerMode)
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
        }).unwrap();
      else await login({ email: email.trim(), password }).unwrap();
    } catch (error) {
      setFormError(messageFrom(error));
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <a className="brand brand-light" href="#">
          <span className="brand-mark">R</span>
          <span>
            renova<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="auth-story-content">
          <span className="eyebrow">RENOVA · HOMA</span>
          <h1>A better way to care for the places we share.</h1>
          <p>
            Bring maintenance requests, property teams, and residents into one
            calm, clear workspace.
          </p>
          <div className="story-stats">
            <div>
              <strong>One place</strong>
              <span>for every request</span>
            </div>
            <div>
              <strong>Clear progress</strong>
              <span>from report to repair</span>
            </div>
          </div>
        </div>
        <span className="auth-footnote">Property care, made more human.</span>
      </section>
      <section className="auth-form-side">
        <div className="auth-card-wrap">
          <div className="auth-mobile-brand">
            <span className="brand-mark">R</span>
            <strong>
              renova<span className="brand-dot">.</span>
            </strong>
          </div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h2>{registerMode ? "Create your account" : "Welcome back"}</h2>
          <p className="muted">
            {registerMode
              ? "Join your property community."
              : "Sign in to continue to Renova Homa."}
          </p>
          {(formError || sessionError) && (
            <Alert variant="danger" className="mt-3">
              {formError || sessionError}
            </Alert>
          )}
          <Form className="auth-form" onSubmit={(event) => void submit(event)}>
            {registerMode && (
              <Form.Group>
                <Form.Label>Full name</Form.Label>
                <Form.Control
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  required
                  autoComplete="name"
                  placeholder="Your name"
                />
              </Form.Group>
            )}
            <Form.Group>
              <Form.Label>Email address</Form.Label>
              <Form.Control
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
                autoComplete={
                  registerMode ? "new-password" : "current-password"
                }
                placeholder="At least 8 characters"
              />
            </Form.Group>
            <Button type="submit" className="w-100 auth-submit" disabled={busy}>
              {busy
                ? "Please wait…"
                : registerMode
                  ? "Create account"
                  : "Sign in"}
            </Button>
          </Form>
          <div className="auth-switch">
            {registerMode ? "Already have an account?" : "New to Renova?"}{" "}
            <button
              type="button"
              onClick={() => {
                setRegisterMode(!registerMode);
                setFormError("");
              }}
            >
              {registerMode ? "Sign in" : "Create an account"}
            </button>
          </div>
          {googleClientId && (
            <>
              <div className="auth-divider">
                <span>or continue with</span>
              </div>
              <div className="google-button">
                <GoogleLogin
                  onSuccess={(credential) => {
                    if (credential.credential)
                      void googleLogin(credential.credential)
                        .unwrap()
                        .catch((error) => setFormError(messageFrom(error)));
                  }}
                  onError={() =>
                    setFormError("Google sign-in could not be completed.")
                  }
                />
              </div>
            </>
          )}
          {!googleClientId && (
            <p className="setup-note">
              Google sign-in appears when <code>VITE_GOOGLE_CLIENT_ID</code> is
              configured.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
