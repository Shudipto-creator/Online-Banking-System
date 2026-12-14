from decimal import Decimal
import time


def _login_customer(client):
    response = client.post("/api/auth/login", json={
        "email": "alice@example.test", "password": "Alice-FINN-Password-2026",
    })
    assert response.status_code == 200
    return client.get("/api/accounts").json()["items"][0]["id"]


def test_internal_transfer_is_atomic_and_idempotent(client):
    source_account_id = _login_customer(client)
    prepare_payload = {
        "source_account_id": source_account_id,
        "destination_account_number": "622200000000000002",
        "amount": "100.00",
        "description": "Test internal transfer",
        "idempotency_key": "test-transfer-idempotency-0001",
    }
    prepared = client.post("/api/transfers/prepare", json=prepare_payload)
    assert prepared.status_code == 200
    body = prepared.json()
    assert body["verification_required"] is False

    completed = client.post(f"/api/transfers/{body['transfer_id']}/confirm", json={})
    assert completed.status_code == 200
    assert completed.json()["status"] == "completed"

    replay = client.post("/api/transfers/prepare", json=prepare_payload)
    assert replay.status_code == 200
    assert replay.json()["status"] == "completed"

    accounts = client.get("/api/accounts").json()["items"]
    balances = {item["account_number"]: Decimal(str(item["balance"])) for item in accounts}
    assert balances["••••0001"] == Decimal("14900.00")


def test_high_value_transfer_requires_one_time_firebase_challenge(client, monkeypatch):
    source_account_id = _login_customer(client)
    prepared = client.post("/api/transfers/prepare", json={
        "source_account_id": source_account_id,
        "destination_account_number": "622200000000000002",
        "amount": "1200.00",
        "description": "Verified transfer",
        "idempotency_key": "test-transfer-email-challenge-0001",
    })
    assert prepared.status_code == 200
    challenge = prepared.json()
    assert challenge["verification_required"] is True

    bypass = client.post(f"/api/transfers/{challenge['transfer_id']}/confirm", json={})
    assert bypass.status_code == 403

    from app.routers import verification
    monkeypatch.setattr(verification, "verify_firebase_id_token", lambda token: {
        "email": "alice@example.test", "uid": "alice-firebase-uid",
        "email_verified": True, "auth_time": int(time.time()),
    })
    result = client.post("/api/verification/complete", json={
        "operation_type": "transfer", "target_id": challenge["transfer_id"],
        "challenge_id": challenge["challenge_id"], "challenge_token": challenge["challenge_token"],
        "firebase_id_token": "test-firebase-id-token",
    })
    assert result.status_code == 200
    assert result.json()["status"] == "completed"

    replay = client.post("/api/verification/complete", json={
        "operation_type": "transfer", "target_id": challenge["transfer_id"],
        "challenge_id": challenge["challenge_id"], "challenge_token": challenge["challenge_token"],
        "firebase_id_token": "test-firebase-id-token",
    })
    assert replay.status_code == 409


def test_projected_daily_total_requires_email_verification(client):
    source_account_id = _login_customer(client)
    small = client.post("/api/transfers/prepare", json={
        "source_account_id": source_account_id,
        "destination_account_number": "622200000000000002",
        "amount": "700.00", "description": "First part of daily total",
        "idempotency_key": "test-daily-risk-transfer-0001",
    }).json()
    assert small["verification_required"] is False
    assert client.post(f"/api/transfers/{small['transfer_id']}/confirm", json={}).status_code == 200

    projected = client.post("/api/transfers/prepare", json={
        "source_account_id": source_account_id,
        "destination_account_number": "622200000000000002",
        "amount": "400.00", "description": "Crossing daily risk threshold",
        "idempotency_key": "test-daily-risk-transfer-0002",
    }).json()
    assert projected["verification_required"] is True
    direct = client.post(f"/api/transfers/{projected['transfer_id']}/confirm", json={})
    assert direct.status_code == 403
