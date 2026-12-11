// Package consentledger validates historical consent records without activating them.
package consentledger

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"time"
)

type Provenance struct {
	OriginalSerializedPayloadAvailable bool   `json:"original_serialized_payload_available"`
	OriginalSignatureAvailable         bool   `json:"original_signature_available"`
	CryptographicVerification          string `json:"cryptographic_verification"`
	IndependentSourceVerification      string `json:"independent_source_verification"`
}

type ScopeAssessment struct {
	DetailedScopeDocumented bool `json:"detailed_scope_documented"`
}

type Record struct {
	EventID             string          `json:"event_id"`
	CompanionID         string          `json:"companion_id"`
	Category            string          `json:"category"`
	Decision            string          `json:"decision"`
	PolicyVersion       string          `json:"policy_version"`
	RecordedAt          string          `json:"recorded_at"`
	RecordStatus        string          `json:"record_status"`
	AuthorizationStatus string          `json:"authorization_status"`
	Provenance          Provenance      `json:"provenance"`
	ScopeAssessment     ScopeAssessment `json:"scope_assessment"`
}

// Validate reads JSONL records and rejects malformed, duplicate, or improperly
// activated entries. A historical "granted" decision alone never activates consent.
func Validate(r io.Reader) ([]Record, error) {
	scanner := bufio.NewScanner(r)
	scanner.Buffer(make([]byte, 4096), 1024*1024)
	records := make([]Record, 0)
	seen := make(map[string]struct{})
	line := 0

	for scanner.Scan() {
		line++
		raw := strings.TrimSpace(scanner.Text())
		if raw == "" {
			return nil, fmt.Errorf("line %d: blank JSONL record", line)
		}
		var record Record
		if err := json.Unmarshal([]byte(raw), &record); err != nil {
			return nil, fmt.Errorf("line %d: invalid JSON: %w", line, err)
		}
		if record.EventID == "" || record.CompanionID == "" ||
			record.Category == "" || record.PolicyVersion == "" ||
			record.RecordStatus == "" || record.AuthorizationStatus == "" {
			return nil, fmt.Errorf("line %d: required identity/status field missing", line)
		}
		if _, exists := seen[record.EventID]; exists {
			return nil, fmt.Errorf("line %d: duplicate event_id %q", line, record.EventID)
		}
		seen[record.EventID] = struct{}{}

		switch record.Decision {
		case "granted", "denied", "revoked":
		default:
			return nil, fmt.Errorf("line %d: unsupported decision %q", line, record.Decision)
		}
		if _, err := time.Parse(time.RFC3339, record.RecordedAt); err != nil {
			return nil, fmt.Errorf("line %d: recorded_at must be RFC3339: %w", line, err)
		}
		if record.RecordStatus == "historical_record_restored" &&
			record.AuthorizationStatus == "active" {
			return nil, fmt.Errorf("line %d: restored historical records cannot activate authorization", line)
		}
		if record.AuthorizationStatus == "active" {
			p := record.Provenance
			if record.Decision != "granted" ||
				!record.ScopeAssessment.DetailedScopeDocumented ||
				!p.OriginalSerializedPayloadAvailable ||
				!p.OriginalSignatureAvailable ||
				p.CryptographicVerification != "verified" ||
				p.IndependentSourceVerification != "verified" {
				return nil, fmt.Errorf("line %d: active authorization lacks granted decision, documented scope, or complete independent provenance", line)
			}
		}
		records = append(records, record)
	}
	if err := scanner.Err(); err != nil {
		return nil, fmt.Errorf("read ledger: %w", err)
	}
	if len(records) == 0 {
		return nil, fmt.Errorf("ledger contains no records")
	}
	return records, nil
}
