package native

import (
	"strings"
	"testing"
)

func TestOriginalCompanionsRemainDiscoverable(t *testing.T) {
	items, err := ListCompanions()
	if err != nil {
		t.Fatal(err)
	}

	expected := map[string]string{
		"YARO-0001":       "Yaro",
		"CANIS-ORIG-0001": "Moss",
		"CANIS-ORIG-0002": "Circuit",
	}

	if len(items) != len(expected) {
		t.Fatalf("expected %d companions, got %d", len(expected), len(items))
	}

	for _, item := range items {
		name, ok := expected[item.ID]
		if !ok {
			t.Errorf("unexpected companion ID: %s", item.ID)
			continue
		}
		if item.Name != name {
			t.Errorf("%s: expected name %s, got %s", item.ID, name, item.Name)
		}
	}
}

func TestAllOriginalCompanionsInteractNatively(t *testing.T) {
	items, err := ListCompanions()
	if err != nil {
		t.Fatal(err)
	}

	SetProviderConsent(false)
	SetMemoryConsent(false)

	for _, item := range items {
		response, err := Interact(item.ID, "Hello")
		if err != nil {
			t.Fatalf("%s interaction failed: %v", item.ID, err)
		}
		if !strings.Contains(response, "Hello, I'm "+item.Name+".") {
			t.Errorf("%s returned unexpected response: %s", item.ID, response)
		}
	}
}

func TestUnknownCompanionIsRejected(t *testing.T) {
	_, err := Interact("UNKNOWN-COMPANION", "Hello")
	if err == nil {
		t.Fatal("expected unknown companion to be rejected")
	}
}
