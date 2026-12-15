package store

import (
	"testing"

	"naracore/backend/internal/config"
)

func TestBalancedJournalACID(t *testing.T) {
	s := New(config.Config{DevMode: true})

	// Unbalanced entry must fail and not mutate COA
	_, err := s.PostManualJournal("Test Unbalanced", "REF-1", "test@naracore.local", []JournalLine{
		{AccountCode: "110100", Debit: 1000000, Credit: 0},
		{AccountCode: "410100", Debit: 0, Credit: 500000},
	})
	if err == nil {
		t.Fatal("expected error for unbalanced journal entry, got nil")
	}

	// Balanced entry must succeed and update balances
	before := s.GetDashboardSummary().CashBalance
	entry, err := s.PostManualJournal("Setoran Kas Operasional", "REF-2", "test@naracore.local", []JournalLine{
		{AccountCode: "110100", Debit: 2500000, Credit: 0},
		{AccountCode: "310000", Debit: 0, Credit: 2500000},
	})
	if err != nil {
		t.Fatalf("expected balanced journal to succeed, got: %v", err)
	}
	if entry.TotalDebit != 2500000 || entry.TotalCredit != 2500000 {
		t.Fatalf("unexpected totals: %+v", entry)
	}
	after := s.GetDashboardSummary().CashBalance
	if after != before+2500000 {
		t.Fatalf("expected cash balance %.2f, got %.2f", before+2500000, after)
	}
}

func TestGoodsReceiptAutoJournalAndRBAC(t *testing.T) {
	s := New(config.Config{DevMode: true})

	if !s.HasMenuAccess("SYSADMIN", "11209") {
		t.Fatal("SYSADMIN must have access to id_menu 11209")
	}
	if s.HasMenuAccess("OPS_STAFF", "11209") {
		t.Fatal("OPS_STAFF must NOT have access to id_menu 11209 by default")
	}

	beforeInv := s.GetDashboardSummary().InventoryValue
	mv, err := s.PostStockMovement("GR", "MAT-STL-01", "VENDOR", "WH-JKT-01", "BCH-TEST", "PO-2026-0041", 10, "ops@naracore.local")
	if err != nil {
		t.Fatalf("GR failed: %v", err)
	}
	if mv.JournalNo == "" {
		t.Fatal("expected auto-journal number on GR")
	}
	afterInv := s.GetDashboardSummary().InventoryValue
	if afterInv != beforeInv+(10*485000) {
		t.Fatalf("inventory value did not auto-post: before=%.2f after=%.2f", beforeInv, afterInv)
	}
}
