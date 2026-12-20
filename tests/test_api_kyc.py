"""Persona KYC status and onboarding API tests."""

from app.database import SessionLocal
from app.models import KycSubmission, User


def _login(client, email, password):
    result = client.post("/api/auth/login", json={"email": email, "password": password})
    assert result.status_code == 200
    return result


def _set_submission(email, status):
    with SessionLocal() as db:
        user = db.query(User).filter(User.email == email).one()
        db.add(KycSubmission(user_id=user.id, reference_id=user.id, status=status))
        db.commit()


def test_active_customer_without_kyc_reports_unverified(client):
    _login(client, "alice@example.com", "Alice-FINN-Password-2026")

    status = client.get("/api/kyc/status")
    assert status.status_code == 200
    assert status.json()["activated"] is True
    assert status.json()["verified"] is False
    assert status.json()["status"] == "not_started"


def test_approved_submission_reports_verified(client):
    _set_submission("alice@example.com", "approved")
    _login(client, "alice@example.com", "Alice-FINN-Password-2026")

    status = client.get("/api/kyc/status")
    assert status.status_code == 200
    assert status.json()["verified"] is True
    assert status.json()["status"] == "approved"


def test_verified_customer_cannot_restart_kyc(client):
    _set_submission("alice@example.com", "approved")
    _login(client, "alice@example.com", "Alice-FINN-Password-2026")

    assert client.post("/api/kyc/start").status_code == 409


def test_unverified_active_customer_can_start_kyc(client, monkeypatch):
    from app.routers import kyc

    monkeypatch.setattr(kyc.persona_kyc, "create_inquiry", lambda db, user, settings, submission: {
        "inquiry_id": "",
        "verification_url": "https://inquiry.withpersona.com/verify?inquiry-template-id=itmpl_test",
        "status": "pending",
        "message": "Open the verification link.",
    })
    _login(client, "alice@example.com", "Alice-FINN-Password-2026")

    result = client.post("/api/kyc/start")
    assert result.status_code == 200
    assert result.json()["status"] == "pending"
