package store

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type BIReportPrompts struct {
	CompanyCode string `json:"companyCode"`
	FiscalYear  string `json:"fiscalYear"`
	ProjectCode string `json:"projectCode"`
	Period      string `json:"period"`
}

type BIScheduledReport struct {
	ID             string          `json:"id,omitempty"`
	ReportCode     string          `json:"report_code"`
	Title          string          `json:"title"`
	Category       string          `json:"category"`
	Format         string          `json:"format"`
	Schedule       string          `json:"schedule"`
	PlatformSource string          `json:"platform_source"`
	Owner          string          `json:"owner"`
	Status         string          `json:"status"`
	Prompts        BIReportPrompts `json:"prompts"`
	LastRunAt      *string         `json:"last_run_at,omitempty"`
	CreatedAt      string          `json:"created_at,omitempty"`
}

func (s *ERPStore) GetBIScheduledReports() ([]BIScheduledReport, error) {
	raw, _, err := s.supabaseRequest(http.MethodGet, "bi_scheduled_reports?select=*&order=created_at.desc", nil, "")
	if err != nil {
		if strings.Contains(err.Error(), "exec_kpi_groups") {
			return nil, errors.New("tabel bi_scheduled_reports belum ada di Supabase. Jalankan file supabase/migrations/003_business_intelligence_schema.sql di Supabase SQL Editor")
		}
		return nil, err
	}
	var rows []BIScheduledReport
	if err := json.Unmarshal(raw, &rows); err != nil {
		return nil, err
	}
	if rows == nil {
		rows = []BIScheduledReport{}
	}
	return rows, nil
}

func (s *ERPStore) CreateBIScheduledReport(input BIScheduledReport) (BIScheduledReport, error) {
	if strings.TrimSpace(input.Title) == "" {
		return BIScheduledReport{}, errors.New("judul dokumen laporan BI wajib diisi")
	}
	if strings.TrimSpace(input.ReportCode) == "" {
		input.ReportCode = fmt.Sprintf("BI-DOC-%d", time.Now().Unix()%10000)
	}
	input.ReportCode = strings.ToUpper(strings.TrimSpace(input.ReportCode))
	if input.Format == "" {
		input.Format = "PDF"
	}
	if input.Category == "" {
		input.Category = "PROJECT_COST"
	}
	if input.Schedule == "" {
		input.Schedule = "WEEKLY"
	}
	if input.PlatformSource == "" {
		input.PlatformSource = "SAP BusinessObjects BI"
	}
	if input.Status == "" {
		input.Status = "SCHEDULED"
	}
	now := time.Now().UTC().Format(time.RFC3339)
	input.LastRunAt = &now

	raw, _, err := s.supabaseRequest(http.MethodPost, "bi_scheduled_reports", input, "return=representation")
	if err != nil {
		if strings.Contains(err.Error(), "exec_kpi_groups") {
			return BIScheduledReport{}, errors.New("tabel bi_scheduled_reports belum ada di Supabase. Jalankan file supabase/migrations/003_business_intelligence_schema.sql di Supabase SQL Editor")
		}
		return BIScheduledReport{}, err
	}
	var rows []BIScheduledReport
	if err := json.Unmarshal(raw, &rows); err != nil || len(rows) == 0 {
		return BIScheduledReport{}, errors.New("gagal membaca hasil penyimpanan dokumen BI dari Supabase")
	}
	return rows[0], nil
}

func (s *ERPStore) DeleteBIScheduledReport(id string) error {
	path := "bi_scheduled_reports?id=eq." + url.QueryEscape(id)
	_, _, err := s.supabaseRequest(http.MethodDelete, path, nil, "")
	return err
}
