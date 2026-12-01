import { useEffect, useRef, useState } from "react";
import Human from "@vladmandic/human";
import { Alert, Button, Card, Form } from "react-bootstrap";
import {
  useDeleteMyFaceProfileMutation,
  useEnrollMyFaceMutation,
  useHasMyFaceProfileQuery,
  useVerifyMyFaceMutation,
} from "../app/graphqlApi";
import type { User } from "../types/models";
import { PageTitle } from "../components/shared";

const human = new Human({
  modelBasePath: "/human-models/",
  face: {
    detector: { enabled: true, maxDetected: 2 },
    mesh: { enabled: true },
    description: { enabled: true },
    antispoof: { enabled: true },
    liveness: { enabled: true },
    emotion: { enabled: false },
    iris: { enabled: false },
  },
});

export function FaceRecognitionPage({ user }: { user: User }) {
  const consentKey = `renova.face-consent.v1.${user.id}`;
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const profileQuery = useHasMyFaceProfileQuery();
  const [enrollMyFace] = useEnrollMyFaceMutation();
  const [verifyMyFace] = useVerifyMyFaceMutation();
  const [deleteMyFaceProfile] = useDeleteMyFaceProfileMutation();
  const [consent, setConsent] = useState(
    localStorage.getItem(consentKey) === "accepted",
  );
  const hasProfile = profileQuery.data === true;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState<"success" | "warning">(
    "success",
  );
  const [error, setError] = useState("");

  useEffect(
    () => () => streamRef.current?.getTracks().forEach((track) => track.stop()),
    [],
  );

  async function startCamera() {
    setError("");
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setError(
        "Camera access was unavailable. Allow camera access and try again.",
      );
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  async function capture() {
    const video = videoRef.current;
    if (!video || video.readyState < 2) {
      setError("Start the camera and wait for the preview before continuing.");
      return;
    }
    setBusy(true);
    setError("");
    setNoticeTone("success");
    setNotice("Loading face models and checking the live camera…");
    try {
      await human.load();
      const result = await human.detect(video);
      if (result.face.length !== 1)
        throw new Error("Make sure only one face is visible in the frame.");
      const face = result.face[0];
      if (!face.embedding?.length)
        throw new Error(
          "The face could not be matched. Adjust the lighting and try again.",
        );
      if (typeof face.real === "number" && face.real < 0.5)
        throw new Error(
          "The camera check could not confirm a live face. Try again in brighter lighting.",
        );
      if (typeof face.live === "number" && face.live < 0.5)
        throw new Error("Please look directly at the camera and try again.");

      if (!hasProfile) {
        await enrollMyFace(face.embedding).unwrap();
        setNotice(
          "Face profile created. Only its numerical descriptor was sent to Renova; no camera image was uploaded.",
        );
      } else {
        const match = await verifyMyFace(face.embedding).unwrap();
        setNoticeTone(match.matched ? "success" : "warning");
        setNotice(
          match.matched
            ? `Face recognized for ${user.name} (${Math.round(match.similarity * 100)}% similarity).`
            : "This face did not match the profile saved on this device.",
        );
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Face recognition could not be completed.",
      );
      setNotice("");
    } finally {
      setBusy(false);
      stopCamera();
    }
  }

  async function removeProfile() {
    try {
      await deleteMyFaceProfile().unwrap();
      localStorage.removeItem(consentKey);
      setConsent(false);
      setNotice(
        "Your server-side face profile and this device’s consent were removed.",
      );
      setError("");
    } catch {
      setError("The face profile could not be removed. Try again.");
    }
  }

  return (
    <>
      <PageTitle
        kicker="OPTIONAL IDENTITY TOOL"
        title="Face recognition"
        description="Try face matching as an advanced feature. This demo never uses face recognition to sign in or authorize sensitive actions."
      />
      <Card className="form-card face-card">
        <Card.Body>
          <div className="form-card-heading">
            <span className="form-icon">◎</span>
            <div>
              <h2>
                {hasProfile ? "Recognize your face" : "Create a face profile"}
              </h2>
              <p>
                Matching runs in your browser and the descriptor is matched by
                the server against your account profile.
              </p>
            </div>
          </div>
          <Alert variant="info">
            Face templates are sensitive biometric data. Enrollment is optional.
            Your camera image is processed in the browser and never uploaded;
            only its numerical descriptor is stored on your account server-side.
            You can delete it at any time. This is a demonstration feature, not
            a secure identity check.
          </Alert>
          {profileQuery.error && (
            <Alert variant="danger">
              Unable to load your face profile. Refresh and try again.
            </Alert>
          )}
          {!consent ? (
            <Form.Check
              type="checkbox"
              className="mb-3"
              label="I agree to store a face descriptor on my account. I understand camera images stay in this browser."
              checked={false}
              onChange={(event) => {
                if (event.target.checked) {
                  localStorage.setItem(consentKey, "accepted");
                  setConsent(true);
                }
              }}
            />
          ) : (
            <div className="face-camera-wrap">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="face-camera"
              />
              <div className="d-flex flex-wrap gap-2 mt-3">
                <Button
                  variant="outline-primary"
                  onClick={() => void startCamera()}
                >
                  Start camera
                </Button>
                <Button
                  disabled={
                    busy ||
                    profileQuery.isLoading ||
                    Boolean(profileQuery.error)
                  }
                  onClick={() => void capture()}
                >
                  {busy || profileQuery.isLoading
                    ? "Checking…"
                    : hasProfile
                      ? "Recognize me"
                      : "Enroll my face"}
                </Button>
                <Button variant="outline-secondary" onClick={stopCamera}>
                  Stop camera
                </Button>
                {hasProfile && (
                  <Button variant="outline-danger" onClick={removeProfile}>
                    Remove face profile
                  </Button>
                )}
              </div>
            </div>
          )}
          {notice && (
            <Alert variant={noticeTone} className="mt-3 mb-0">
              {notice}
            </Alert>
          )}
          {error && (
            <Alert variant="danger" className="mt-3 mb-0">
              {error}
            </Alert>
          )}
        </Card.Body>
      </Card>
    </>
  );
}
