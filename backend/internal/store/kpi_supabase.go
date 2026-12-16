package store

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type KpiDefaultFilters struct {
	CompanyCode string `json:"companyCode"`
	FiscalYear  string `json:"fiscalYear"`
	Plant       string `json:"plant"`
	Period      string `json:"period"`
}

type KpiGroup struct {
	ID           string `json:"id,omitempty"`
	Code         string `json:"code"`
	Name         string `json:"name"`
	BusinessUnit string `json:"business_unit"`
	Owner        string `json:"owner"`
	Status       string `json:"status"`
	Description  string `json:"description"`
	CreatedAt    string `json:"created_at,omitempty"`
}

type KpiDefinition struct {
	ID                    string            `json:"id,omitempty"`
	Code                  string            `json:"code"`
	Title                 string            `json:"title"`
	Description           string            `json:"description"`
	Kind                  string            `json:"kind"`
	Status                string            `json:"status"`
	GroupID               string            `json:"group_id"`
	Owner                 string            `json:"owner"`
	SourceType            string            `json:"source_type"`
	SourceName            string            `json:"source_name"`
	Measure               string            `json:"measure"`
	MeasureBinding        string            `json:"measure_binding"`
	Dimensions            []string          `json:"dimensions"`
	DefaultFilters        KpiDefaultFilters `json:"default_filters"`
	SemanticObject        string            `json:"semantic_object"`
	SemanticAction        string            `json:"semantic_action"`
	EvalRegion            string            `json:"eval_region"`
	EvalPeriod            string            `json:"eval_period"`
	GoalType              string            `json:"goal_type"`
	TargetValue           float64           `json:"target_value"`
	WarningThreshold      float64           `json:"warning_threshold"`
	CriticalThreshold     float64           `json:"critical_threshold"`
	ScalingFactor         string            `json:"scaling_factor"`
	Unit                  string            `json:"unit"`
	DecimalPlaces         int               `json:"decimal_places"`
	VisualizationType     string            `json:"visualization_type"`
	ChartType             string            `json:"chart_type"`
	DrillDownRoute        string            `json:"drill_down_route"`
	PreserveFilterContext bool              `json:"preserve_filter_context"`
	TileType              string            `json:"tile_type"`
	TileTitle             string            `json:"tile_title"`
	TileSubtitle          string            `json:"tile_subtitle"`
	TargetCatalog         string            `json:"target_catalog"`
	RefreshInterval       string            `json:"refresh_interval"`
	TilePublished         bool              `json:"tile_published"`
	SacEnabled            bool              `json:"sac_enabled"`
	SacStoryID            string            `json:"sac_story_id"`
	SacTenantURL          string            `json:"sac_tenant_url"`
	UpdatedAt             string            `json:"updated_at,omitempty"`
}

type KpiWorkspaceResponse struct {
	Groups []KpiGroup      `json:"groups"`
	Kpis   []KpiDefinition `json:"kpis"`
}

func (s *ERPStore) supabaseKey() (string, error) {
	if !s.cfg.HasSupabase() {
		return "", errors.New("konfigurasi SUPABASE_URL dan SUPABASE_SECRET_KEY belum aktif di backend/.env")
	}
	apiKey := s.cfg.SupabaseServiceRoleKey
	if apiKey == "" {
		apiKey = s.cfg.SupabaseAnonKey
	}
	if apiKey == "" {
		return "", errors.New("API key Supabase belum diisi")
	}
	return apiKey, nil
}

func (s *ERPStore) supabaseRequest(method, path string, payload any, prefer string) ([]byte, int, error) {
	apiKey, err := s.supabaseKey()
	if err != nil {
		return nil, 0, err
	}
	var bodyReader io.Reader
	if payload != nil {
		raw, err := json.Marshal(payload)
		if err != nil {
			return nil, 0, err
		}
		bodyReader = bytes.NewReader(raw)
	}
	endpoint := strings.TrimRight(s.cfg.SupabaseURL, "/") + "/rest/v1/" + strings.TrimLeft(path, "/")
	req, err := http.NewRequest(method, endpoint, bodyReader)
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("apikey", apiKey)
	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("User-Agent", "naracore-erp-backend/1.0")
	req.Header.Set("Accept", "application/json")
	if payload != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if prefer != "" {
		req.Header.Set("Prefer", prefer)
	}

	client := &http.Client{Timeout: 8 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, resp.StatusCode, err
	}
	if resp.StatusCode >= 400 {
		msg := strings.TrimSpace(string(respBytes))
		if strings.Contains(msg, "PGRST205") || strings.Contains(strings.ToLower(msg), "could not find the table") {
			return nil, resp.StatusCode, errors.New("tabel exec_kpi_groups / exec_kpi_definitions belum ada di Supabase. Jalankan file supabase/migrations/002_management_kpi_schema.sql di Supabase SQL Editor")
		}
		return nil, resp.StatusCode, fmt.Errorf("supabase error (%d): %s", resp.StatusCode, msg)
	}
	return respBytes, resp.StatusCode, nil
}

func (s *ERPStore) GetKPIWorkspace() (KpiWorkspaceResponse, error) {
	grpBytes, _, err := s.supabaseRequest(http.MethodGet, "exec_kpi_groups?select=*&order=created_at.asc", nil, "")
	if err != nil {
		return KpiWorkspaceResponse{}, err
	}
	kpiBytes, _, err := s.supabaseRequest(http.MethodGet, "exec_kpi_definitions?select=*&order=updated_at.desc", nil, "")
	if err != nil {
		return KpiWorkspaceResponse{}, err
	}
	var groups []KpiGroup
	if err := json.Unmarshal(grpBytes, &groups); err != nil {
		return KpiWorkspaceResponse{}, err
	}
	var kpis []KpiDefinition
	if err := json.Unmarshal(kpiBytes, &kpis); err != nil {
		return KpiWorkspaceResponse{}, err
	}
	if groups == nil {
		groups = []KpiGroup{}
	}
	if kpis == nil {
		kpis = []KpiDefinition{}
	}
	return KpiWorkspaceResponse{Groups: groups, Kpis: kpis}, nil
}

func (s *ERPStore) CreateKPIGroup(input KpiGroup) (KpiGroup, error) {
	if strings.TrimSpace(input.Name) == "" {
		return KpiGroup{}, errors.New("nama grup KPI wajib diisi")
	}
	if strings.TrimSpace(input.Code) == "" {
		input.Code = fmt.Sprintf("GRP-%d", time.Now().Unix()%10000)
	}
	input.Code = strings.ToUpper(strings.TrimSpace(input.Code))
	if input.Status == "" {
		input.Status = "ACTIVE"
	}
	if input.Owner == "" {
		input.Owner = "Executive Owner"
	}

	raw, _, err := s.supabaseRequest(http.MethodPost, "exec_kpi_groups", input, "return=representation")
	if err != nil {
		return KpiGroup{}, err
	}
	var rows []KpiGroup
	if err := json.Unmarshal(raw, &rows); err != nil || len(rows) == 0 {
		return KpiGroup{}, errors.New("gagal membaca hasil penyimpanan grup KPI dari Supabase")
	}
	return rows[0], nil
}

func (s *ERPStore) CreateKPIDefinition(input KpiDefinition) (KpiDefinition, error) {
	if strings.TrimSpace(input.Title) == "" {
		return KpiDefinition{}, errors.New("judul KPI / Report wajib diisi")
	}
	if strings.TrimSpace(input.GroupID) == "" {
		return KpiDefinition{}, errors.New("grup KPI wajib dipilih")
	}
	if strings.TrimSpace(input.Code) == "" {
		input.Code = fmt.Sprintf("%s-%d", strings.ToUpper(input.Kind), time.Now().Unix()%10000)
	}
	input.Code = strings.ToUpper(strings.TrimSpace(input.Code))
	if len(input.Dimensions) == 0 {
		input.Dimensions = []string{"CompanyCode", "FiscalPeriod"}
	}
	if input.TileTitle == "" {
		input.TileTitle = input.Title
	}
	input.UpdatedAt = time.Now().UTC().Format(time.RFC3339)

	raw, _, err := s.supabaseRequest(http.MethodPost, "exec_kpi_definitions", input, "return=representation")
	if err != nil {
		return KpiDefinition{}, err
	}
	var rows []KpiDefinition
	if err := json.Unmarshal(raw, &rows); err != nil || len(rows) == 0 {
		return KpiDefinition{}, errors.New("gagal membaca hasil penyimpanan KPI dari Supabase")
	}
	return rows[0], nil
}

func (s *ERPStore) UpdateKPIDefinition(id string, patch map[string]any) (KpiDefinition, error) {
	if strings.TrimSpace(id) == "" {
		return KpiDefinition{}, errors.New("ID KPI tidak valid")
	}
	delete(patch, "id")
	patch["updated_at"] = time.Now().UTC().Format(time.RFC3339)
	path := "exec_kpi_definitions?id=eq." + url.QueryEscape(id)
	raw, _, err := s.supabaseRequest(http.MethodPatch, path, patch, "return=representation")
	if err != nil {
		return KpiDefinition{}, err
	}
	var rows []KpiDefinition
	if err := json.Unmarshal(raw, &rows); err != nil || len(rows) == 0 {
		return KpiDefinition{}, errors.New("definisi KPI tidak ditemukan di Supabase")
	}
	return rows[0], nil
}

func (s *ERPStore) DuplicateKPIDefinition(id string) (KpiDefinition, error) {
	path := "exec_kpi_definitions?id=eq." + url.QueryEscape(id) + "&select=*"
	raw, _, err := s.supabaseRequest(http.MethodGet, path, nil, "")
	if err != nil {
		return KpiDefinition{}, err
	}
	var rows []KpiDefinition
	if err := json.Unmarshal(raw, &rows); err != nil || len(rows) == 0 {
		return KpiDefinition{}, errors.New("KPI sumber tidak ditemukan di Supabase")
	}
	src := rows[0]
	src.ID = ""
	src.Code = fmt.Sprintf("%s-COPY-%d", src.Code, time.Now().Unix()%1000)
	src.Title = src.Title + " (Salinan)"
	src.Status = "DRAFT"
	src.TilePublished = false
	return s.CreateKPIDefinition(src)
}

func (s *ERPStore) TransportKPIDefinition(id string) (KpiDefinition, error) {
	return s.UpdateKPIDefinition(id, map[string]any{
		"status": "TRANSPORTED",
	})
}

func (s *ERPStore) DeleteKPIDefinition(id string) error {
	path := "exec_kpi_definitions?id=eq." + url.QueryEscape(id)
	_, _, err := s.supabaseRequest(http.MethodDelete, path, nil, "")
	return err
}
