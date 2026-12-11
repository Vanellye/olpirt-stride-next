package consentledger

import (
	"os"
	"strings"
	"testing"
)

func TestRepositoryLedgerRemainsHistorical(t *testing.T) {
	f, err := os.Open("../../canis/settings/consent-ledger.jsonl")
	if err != nil { t.Fatal(err) }
	defer f.Close()
	records, err := Validate(f)
	if err != nil { t.Fatal(err) }
	if len(records) != 1 { t.Fatalf("expected one restored historical record, got %d", len(records)) }
	got := records[0]
	if got.EventID != "consent-event-001" ||
		got.CompanionID != "CANIS-ORIG-0001" ||
		got.Decision != "granted" ||
		got.RecordStatus != "historical_record_restored" ||
		got.AuthorizationStatus != "not_active_pending_provenance_and_scope_verification" {
		t.Fatalf("historical event identity/status changed: %+v", got)
	}
}

func TestRejectsActiveConsentWithoutIndependentProvenance(t *testing.T) {
	input := `{"event_id":"e1","companion_id":"CANIS-ORIG-0001","category":"memory","decision":"granted","policy_version":"1","recorded_at":"2026-11-30T00:00:00Z","record_status":"current","authorization_status":"active","scope_assessment":{"detailed_scope_documented":true}}`
	if _, err := Validate(strings.NewReader(input)); err == nil {
		t.Fatal("expected missing provenance to block activation")
	}
}

func TestRejectsActiveConsentWithoutDocumentedScope(t *testing.T) {
	input := `{"event_id":"e1","companion_id":"CANIS-ORIG-0001","category":"memory","decision":"granted","policy_version":"1","recorded_at":"2026-11-30T00:00:00Z","record_status":"current","authorization_status":"active","provenance":{"original_serialized_payload_available":true,"original_signature_available":true,"cryptographic_verification":"verified","independent_source_verification":"verified"},"scope_assessment":{"detailed_scope_documented":false}}`
	if _, err := Validate(strings.NewReader(input)); err == nil {
		t.Fatal("expected undocumented scope to block activation")
	}
}

func TestRejectsDuplicateEventIDs(t *testing.T) {
	record := `{"event_id":"e1","companion_id":"CANIS-ORIG-0001","category":"memory","decision":"granted","policy_version":"1","recorded_at":"2026-11-30T00:00:00Z","record_status":"historical_record_restored","authorization_status":"inactive"}`
	if _, err := Validate(strings.NewReader(record+"\n"+record)); err == nil {
		t.Fatal("expected duplicate event ID to be rejected")
	}
}

func TestRejectsInvalidTimestamp(t *testing.T) {
	input := `{"event_id":"e1","companion_id":"CANIS-ORIG-0001","category":"memory","decision":"granted","policy_version":"1","recorded_at":"yesterday","record_status":"historical_record_restored","authorization_status":"inactive"}`
	if _, err := Validate(strings.NewReader(input)); err == nil {
		t.Fatal("expected invalid timestamp to be rejected")
	}
}
