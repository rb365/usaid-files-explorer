SCHEMA = """
CREATE TABLE IF NOT EXISTS ingest_runs (
    run_id VARCHAR PRIMARY KEY,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    duckdb_version VARCHAR,
    index_url VARCHAR,
    index_fetched_at VARCHAR,
    index_sha256 VARCHAR,
    publisher_notice VARCHAR,
    zip_url VARCHAR,
    record_count INTEGER,
    notes VARCHAR
);

CREATE TABLE IF NOT EXISTS documents (
    doc_id VARCHAR PRIMARY KEY,
    release_ordinal INTEGER,
    publisher_record_id VARCHAR,
    title VARCHAR,
    publisher_category VARCHAR,
    publisher_detail VARCHAR,
    filename VARCHAR,
    media_type VARCHAR,
    source_url VARCHAR,
    local_path VARCHAR,
    sha256 VARCHAR,
    sha256_prefix VARCHAR,
    prefix_ok BOOLEAN,
    byte_size BIGINT,
    download_status VARCHAR,
    download_error VARCHAR,
    page_count INTEGER,
    text_page_count INTEGER
);

CREATE TABLE IF NOT EXISTS pages (
    doc_id VARCHAR,
    page_number INTEGER,
    sheet_name VARCHAR,
    text VARCHAR,
    char_count INTEGER,
    extract_method VARCHAR,
    extract_error VARCHAR
);

CREATE TABLE IF NOT EXISTS sheet_cells (
    doc_id VARCHAR,
    sheet_name VARCHAR,
    row_number INTEGER,
    column_number INTEGER,
    column_letter VARCHAR,
    value_text VARCHAR
);

CREATE TABLE IF NOT EXISTS entities (
    entity_id VARCHAR PRIMARY KEY,
    entity_type VARCHAR,
    name VARCHAR,
    kind VARCHAR,
    resolve_awards BOOLEAN
);

CREATE TABLE IF NOT EXISTS mentions (
    mention_id VARCHAR PRIMARY KEY,
    entity_id VARCHAR,
    doc_id VARCHAR,
    page_number INTEGER,
    sheet_name VARCHAR,
    row_number INTEGER,
    char_start INTEGER,
    char_end INTEGER,
    quote VARCHAR,
    extractor VARCHAR,
    ambiguous BOOLEAN
);

CREATE TABLE IF NOT EXISTS document_amounts (
    amount_id VARCHAR PRIMARY KEY,
    doc_id VARCHAR,
    page_number INTEGER,
    sheet_name VARCHAR,
    row_number INTEGER,
    raw_text VARCHAR,
    amount_usd DOUBLE,
    qualifier VARCHAR,
    parse_method VARCHAR,
    quote VARCHAR
);

CREATE TABLE IF NOT EXISTS document_dates (
    date_id VARCHAR PRIMARY KEY,
    doc_id VARCHAR,
    page_number INTEGER,
    sheet_name VARCHAR,
    row_number INTEGER,
    raw_text VARCHAR,
    parsed_date DATE,
    quote VARCHAR
);

CREATE TABLE IF NOT EXISTS document_identifiers (
    identifier_id VARCHAR PRIMARY KEY,
    doc_id VARCHAR,
    page_number INTEGER,
    sheet_name VARCHAR,
    row_number INTEGER,
    identifier_type VARCHAR,
    raw_text VARCHAR,
    normalized VARCHAR,
    quote VARCHAR
);

CREATE TABLE IF NOT EXISTS entity_matches (
    match_id VARCHAR PRIMARY KEY,
    entity_id VARCHAR,
    recipient_name VARCHAR,
    recipient_uei VARCHAR,
    recipient_key VARCHAR,
    method VARCHAR,
    confidence DOUBLE,
    include_in_totals BOOLEAN,
    evidence VARCHAR
);

CREATE TABLE IF NOT EXISTS awards (
    generated_internal_id VARCHAR PRIMARY KEY,
    award_id VARCHAR,
    recipient_name VARCHAR,
    recipient_uei VARCHAR,
    recipient_key VARCHAR,
    award_amount DOUBLE,
    total_outlays DOUBLE,
    award_amount_field VARCHAR,
    description VARCHAR,
    award_type VARCHAR,
    award_type_group VARCHAR,
    awarding_agency VARCHAR,
    awarding_sub_agency VARCHAR,
    awarding_office VARCHAR,
    funding_agency VARCHAR,
    funding_sub_agency VARCHAR,
    funding_office VARCHAR,
    start_date DATE,
    end_date DATE,
    base_obligation_date DATE,
    fiscal_year INTEGER,
    place_country_code VARCHAR,
    place_country_name VARCHAR,
    cfda_number VARCHAR,
    usaid_role VARCHAR,
    query_id VARCHAR,
    source_url VARCHAR,
    total_obligation DOUBLE,
    detail_total_outlay DOUBLE,
    total_subaward_amount DOUBLE,
    detail_subaward_count INTEGER,
    base_and_all_options DOUBLE,
    date_signed DATE,
    parent_uei VARCHAR,
    parent_recipient_name VARCHAR,
    quality_flags VARCHAR,
    subaward_counted DOUBLE
);

CREATE TABLE IF NOT EXISTS subawards (
    subaward_key VARCHAR PRIMARY KEY,
    prime_generated_internal_id VARCHAR,
    prime_award_id VARCHAR,
    prime_recipient_name VARCHAR,
    subaward_id VARCHAR,
    subrecipient_name VARCHAR,
    amount DOUBLE,
    action_date DATE,
    description VARCHAR,
    source VARCHAR,
    source_url VARCHAR,
    query_id VARCHAR,
    counts_in_total BOOLEAN,
    dedupe_status VARCHAR
);

CREATE TABLE IF NOT EXISTS obligations_by_year (
    recipient_key VARCHAR,
    recipient_name VARCHAR,
    fiscal_year INTEGER,
    aggregated_amount DOUBLE,
    contract_obligations DOUBLE,
    grant_obligations DOUBLE,
    idv_obligations DOUBLE,
    loan_obligations DOUBLE,
    direct_obligations DOUBLE,
    other_obligations DOUBLE,
    query_id VARCHAR
);

CREATE TABLE IF NOT EXISTS award_queries (
    query_id VARCHAR PRIMARY KEY,
    endpoint VARCHAR,
    request_json VARCHAR,
    http_status INTEGER,
    retrieved_at TIMESTAMP,
    note VARCHAR
);

CREATE TABLE IF NOT EXISTS document_award_links (
    link_id VARCHAR PRIMARY KEY,
    doc_id VARCHAR,
    page_number INTEGER,
    sheet_name VARCHAR,
    row_number INTEGER,
    generated_internal_id VARCHAR,
    recipient_uei VARCHAR,
    identifier_type VARCHAR,
    confidence DOUBLE,
    quote VARCHAR,
    method VARCHAR
);

CREATE TABLE IF NOT EXISTS source_notes (
    note_id VARCHAR PRIMARY KEY,
    topic VARCHAR,
    note VARCHAR
);

CREATE TABLE IF NOT EXISTS subaward_fetches (
    generated_internal_id VARCHAR PRIMARY KEY,
    pages_fetched INTEGER,
    complete BOOLEAN,
    note VARCHAR
);

CREATE TABLE IF NOT EXISTS reconciliation (
    row_id VARCHAR PRIMARY KEY,
    scope VARCHAR,
    recipient_key VARCHAR,
    recipient_name VARCHAR,
    metric VARCHAR,
    explorer_amount DOUBLE,
    usaspending_amount DOUBLE,
    difference DOUBLE,
    difference_pct DOUBLE,
    within_tolerance BOOLEAN,
    reason VARCHAR
);

CREATE TABLE IF NOT EXISTS obligation_checks (
    generated_internal_id VARCHAR,
    award_amount DOUBLE,
    detail_total_obligation DOUBLE,
    search_outlays DOUBLE,
    detail_total_outlay DOUBLE,
    amounts_equal BOOLEAN,
    outlays_equal BOOLEAN
);
"""
