/**
 * CRM (Customer Relationship Management) Patch
 * Contacts, leads, deals, pipeline, activities, segments, automation, scoring
 */

module.exports = {
  async up(_, db) {
    // ── CRM Contacts (extends customers with CRM fields) ───
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER UNIQUE,
      first_name TEXT,
      last_name TEXT,
      email TEXT,
      phone TEXT,
      company TEXT,
      job_title TEXT,
      avatar_url TEXT,
      source TEXT, -- 'website','referral','ads','organic','direct','campaign','import'
      source_details_json TEXT,
      lead_status TEXT DEFAULT 'new', -- 'new','contacted','qualified','unqualified','converted','lost'
      lead_score INTEGER DEFAULT 0,
      customer_type TEXT DEFAULT 'prospect', -- 'prospect','lead','opportunity','customer','evangelist'
      lifecycle_stage TEXT, -- 'subscriber','lead','mql','sql','opportunity','customer','evangelist'
      tags_json TEXT, -- ['vip','enterprise','priority','hot-lead']
      custom_fields_json TEXT,
      social_profiles_json TEXT, -- linkedin, twitter, facebook
      address_json TEXT,
      birthday DATE,
      anniversary DATE,
      preferred_channel TEXT, -- 'email','phone','whatsapp','sms'
      timezone TEXT,
      language TEXT DEFAULT 'en',
      do_not_contact INTEGER DEFAULT 0,
      unsubscribed_at DATETIME,
      last_contacted_at DATETIME,
      last_activity_at DATETIME,
      assigned_to INTEGER, -- user_id
      owner_user_id INTEGER,
      team_id INTEGER,
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Companies (B2B) ────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      domain TEXT,
      logo_url TEXT,
      industry TEXT,
      size TEXT, -- '1-10','11-50','51-200','201-500','500+'
      annual_revenue TEXT,
      country TEXT,
      state TEXT,
      city TEXT,
      postal_code TEXT,
      address_json TEXT,
      phone TEXT,
      email TEXT,
      website TEXT,
      linkedin_url TEXT,
      twitter_url TEXT,
      facebook_url TEXT,
      description TEXT,
      tags_json TEXT,
      custom_fields_json TEXT,
      parent_company_id INTEGER,
      primary_contact_id INTEGER,
      assigned_to INTEGER,
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Deals / Opportunities ──────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact_id INTEGER,
      company_id INTEGER,
      pipeline_id INTEGER,
      stage_id INTEGER,
      status TEXT DEFAULT 'open', -- 'open','won','lost','abandoned'
      amount_cents INTEGER DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      expected_close_date DATE,
      closed_at DATETIME,
      won_reason TEXT,
      lost_reason TEXT,
      probability INTEGER DEFAULT 50, -- 0-100
      weighted_amount_cents INTEGER DEFAULT 0,
      source TEXT,
      product_service TEXT,
      description TEXT,
      next_step TEXT,
      position INTEGER DEFAULT 0,
      assigned_to INTEGER,
      tags_json TEXT,
      custom_fields_json TEXT,
      lost_to_competitor TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Pipelines (Multiple sales pipelines) ───────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_pipelines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      is_default INTEGER DEFAULT 0,
      target_currency TEXT DEFAULT 'USD',
      display_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Pipeline Stages ────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_pipeline_stages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pipeline_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      probability INTEGER DEFAULT 50,
      color TEXT, -- for UI
      display_order INTEGER DEFAULT 0,
      is_won_stage INTEGER DEFAULT 0,
      is_lost_stage INTEGER DEFAULT 0,
      auto_move_after_days INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Activities (Calls, emails, meetings, tasks) ────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL, -- 'call','email','meeting','task','note','whatsapp','sms','demo','follow_up'
      subject TEXT,
      description TEXT,
      contact_id INTEGER,
      deal_id INTEGER,
      company_id INTEGER,
      assigned_to INTEGER,
      created_by INTEGER,
      status TEXT DEFAULT 'pending', -- 'pending','completed','cancelled','overdue'
      priority TEXT DEFAULT 'medium', -- 'low','medium','high','urgent'
      due_date DATETIME,
      completed_at DATETIME,
      duration_minutes INTEGER,
      outcome TEXT, -- 'successful','unsuccessful','rescheduled','no_answer','follow_up_needed'
      location TEXT, -- for meetings
      attendees_json TEXT, -- for meetings
      related_to_type TEXT, -- 'contact','deal','company'
      related_to_id INTEGER,
      metadata_json TEXT, -- call recording URL, email details, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Notes ──────────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER,
      deal_id INTEGER,
      company_id INTEGER,
      content TEXT NOT NULL,
      pinned INTEGER DEFAULT 0,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Tags ───────────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      color TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Segments (saved filters) ───────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_segments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      filters_json TEXT NOT NULL, -- structured filter conditions
      contact_count INTEGER DEFAULT 0,
      last_refreshed_at DATETIME,
      is_dynamic INTEGER DEFAULT 1,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Lead Scoring Rules ─────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_lead_scoring_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      trigger_event TEXT NOT NULL, -- 'opened_email','clicked_link','visited_pricing','downloaded_resource','booked_meeting'
      condition_json TEXT, -- additional filters
      score_change INTEGER NOT NULL,
      is_active INTEGER DEFAULT 1,
      cooldown_hours INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Lead Score History ─────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_lead_score_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER NOT NULL,
      rule_id INTEGER,
      score_change INTEGER NOT NULL,
      previous_score INTEGER,
      new_score INTEGER,
      trigger_event TEXT,
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Email Templates (CRM-specific) ─────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_email_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_html TEXT NOT NULL,
      body_text TEXT,
      category TEXT, -- 'introduction','follow_up','proposal','thank_you','win_back','reengagement'
      is_shared INTEGER DEFAULT 0,
      variables_json TEXT, -- ['first_name','company_name','meeting_date',...]
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Email Sequences (Drip campaigns) ───────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_email_sequences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'draft', -- 'draft','active','paused','completed'
      trigger_event TEXT, -- 'new_lead','tagged','stage_changed','manual'
      trigger_filter_json TEXT,
      steps_json TEXT, -- [{template_id, delay_days, send_time}]
      enrolled_count INTEGER DEFAULT 0,
      active_count INTEGER DEFAULT 0,
      completed_count INTEGER DEFAULT 0,
      reply_count INTEGER DEFAULT 0,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.exec(`CREATE TABLE IF NOT EXISTS crm_sequence_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sequence_id INTEGER NOT NULL,
      contact_id INTEGER NOT NULL,
      status TEXT DEFAULT 'active', -- 'active','paused','completed','unsubscribed'
      current_step INTEGER DEFAULT 0,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      next_send_at DATETIME,
      completed_at DATETIME
    )`);

    // ── Workflow Automation ────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_workflows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      trigger_type TEXT NOT NULL, -- 'contact_created','stage_changed','tag_added','field_updated','time_elapsed','email_opened'
      trigger_config_json TEXT,
      conditions_json TEXT,
      actions_json TEXT NOT NULL, -- [{type:'send_email',template_id,delay:1}]
      is_active INTEGER DEFAULT 1,
      execution_count INTEGER DEFAULT 0,
      last_executed_at DATETIME,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.exec(`CREATE TABLE IF NOT EXISTS crm_workflow_executions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workflow_id INTEGER NOT NULL,
      contact_id INTEGER,
      deal_id INTEGER,
      status TEXT DEFAULT 'pending', -- 'pending','running','completed','failed'
      actions_executed_json TEXT,
      error_message TEXT,
      started_at DATETIME,
      completed_at DATETIME
    )`);

    // ── Custom Fields ──────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_custom_fields (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL, -- 'contact','company','deal'
      name TEXT NOT NULL,
      label TEXT NOT NULL,
      field_type TEXT NOT NULL, -- 'text','number','date','select','multiselect','checkbox','url','email','phone'
      options_json TEXT, -- for select/multiselect
      is_required INTEGER DEFAULT 0,
      display_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Tasks (full task management) ───────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      contact_id INTEGER,
      deal_id INTEGER,
      company_id INTEGER,
      assigned_to INTEGER,
      created_by INTEGER,
      status TEXT DEFAULT 'pending', -- 'pending','in_progress','completed','cancelled'
      priority TEXT DEFAULT 'medium',
      due_date DATETIME,
      completed_at DATETIME,
      reminder_at DATETIME,
      tags_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Appointments / Meetings ────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT DEFAULT 'meeting', -- 'meeting','demo','call','consultation','presentation'
      contact_id INTEGER,
      deal_id INTEGER,
      assigned_to INTEGER,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      timezone TEXT,
      location TEXT, -- physical address or video link
      meeting_url TEXT,
      meeting_platform TEXT, -- 'zoom','google_meet','teams','webex','inhouse'
      meeting_id TEXT,
      meeting_password TEXT,
      status TEXT DEFAULT 'scheduled', -- 'scheduled','confirmed','rescheduled','completed','cancelled','no_show'
      attendees_json TEXT,
      notes TEXT,
      outcome TEXT,
      related_booking_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Sales Targets ──────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_sales_targets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      team_id INTEGER,
      period_type TEXT NOT NULL, -- 'monthly','quarterly','yearly'
      period_start DATE NOT NULL,
      period_end DATE NOT NULL,
      target_amount_cents INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      actual_amount_cents INTEGER DEFAULT 0,
      target_deals INTEGER DEFAULT 0,
      actual_deals INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Activity Timeline (unified activity feed) ──────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_timeline (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL, -- 'contact','deal','company'
      entity_id INTEGER NOT NULL,
      event_type TEXT NOT NULL, -- 'created','updated','note_added','email_sent','call_logged','meeting_booked','stage_changed','tag_added','score_changed','file_uploaded'
      event_data_json TEXT,
      description TEXT,
      actor_user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Forecasts ──────────────────────────────────────────
    await db.exec(`CREATE TABLE IF NOT EXISTS crm_forecasts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      period_type TEXT, -- 'monthly','quarterly'
      period_start DATE,
      period_end DATE,
      forecast_amount_cents INTEGER NOT NULL,
      best_case_cents INTEGER,
      worst_case_cents INTEGER,
      committed_cents INTEGER,
      pipeline_cents INTEGER,
      weighted_cents INTEGER,
      notes TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // ── Seed Default Pipeline ──────────────────────────────
    const defaultPipeline = {
      name: 'Sales Pipeline',
      description: 'Default sales pipeline',
      is_default: 1,
    };
    const pipelineResult = await db.run(
      `INSERT OR IGNORE INTO crm_pipelines (name, description, is_default) VALUES (?, ?, ?)`,
      [defaultPipeline.name, defaultPipeline.description, defaultPipeline.is_default]
    );

    const stages = [
      { name: 'Lead In', probability: 10, color: '#94a3b8', is_won_stage: 0, is_lost_stage: 0 },
      { name: 'Contacted', probability: 25, color: '#3b82f6', is_won_stage: 0, is_lost_stage: 0 },
      { name: 'Qualified', probability: 50, color: '#6366f1', is_won_stage: 0, is_lost_stage: 0 },
      { name: 'Proposal', probability: 75, color: '#f59e0b', is_won_stage: 0, is_lost_stage: 0 },
      { name: 'Negotiation', probability: 90, color: '#ec4899', is_won_stage: 0, is_lost_stage: 0 },
      { name: 'Won', probability: 100, color: '#10b981', is_won_stage: 1, is_lost_stage: 0 },
      { name: 'Lost', probability: 0, color: '#ef4444', is_won_stage: 0, is_lost_stage: 1 },
    ];

    // Try to find pipeline id
    const pipelineRow = await db.get(`SELECT id FROM crm_pipelines WHERE is_default = 1 LIMIT 1`);
    const pipelineId = pipelineRow?.id || 1;

    const insertStage = db.prepare(`INSERT OR IGNORE INTO crm_pipeline_stages (pipeline_id, name, probability, color, display_order, is_won_stage, is_lost_stage) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    stages.forEach((s, i) => {
      insertStage.run(pipelineId, s.name, s.probability, s.color, i, s.is_won_stage, s.is_lost_stage);
    });

    // ── Seed Default Tags ──────────────────────────────────
    const tags = [
      { name: 'VIP', color: '#ec4899' },
      { name: 'Enterprise', color: '#6366f1' },
      { name: 'SMB', color: '#10b981' },
      { name: 'Hot Lead', color: '#f59e0b' },
      { name: 'Cold Lead', color: '#94a3b8' },
      { name: 'Referral', color: '#06b6d4' },
      { name: 'Priority', color: '#ef4444' },
    ];
    const insertTag = db.prepare(`INSERT OR IGNORE INTO crm_tags (name, color) VALUES (?, ?)`);
    tags.forEach(t => insertTag.run(t.name, t.color));

    // ── Seed Lead Scoring Rules ────────────────────────────
    const scoringRules = [
      { name: 'Visited Pricing', trigger_event: 'visited_pricing', score_change: 25 },
      { name: 'Downloaded Whitepaper', trigger_event: 'downloaded_resource', score_change: 15 },
      { name: 'Booked Meeting', trigger_event: 'booked_meeting', score_change: 40 },
      { name: 'Opened 3+ Emails', trigger_event: 'opened_email', score_change: 5, condition_json: '{"frequency":"3_in_30_days"}' },
      { name: 'Replied to Email', trigger_event: 'email_replied', score_change: 30 },
      { name: 'Clicked Link', trigger_event: 'clicked_link', score_change: 10 },
      { name: 'Form Submitted', trigger_event: 'form_submitted', score_change: 20 },
      { name: 'Demo Requested', trigger_event: 'demo_requested', score_change: 50 },
    ];
    const insertRule = db.prepare(`INSERT OR IGNORE INTO crm_lead_scoring_rules (name, trigger_event, score_change, condition_json) VALUES (?, ?, ?, ?)`);
    scoringRules.forEach(r => insertRule.run(r.name, r.trigger_event, r.score_change, r.condition_json || null));

    // ── Seed Email Templates ───────────────────────────────
    const templates = [
      { name: 'Welcome Email', subject: 'Welcome to {{company_name}}!', body_html: '<p>Hi {{first_name}},</p><p>Thanks for joining us!</p>', category: 'introduction', variables_json: '["first_name","company_name"]' },
      { name: 'Follow Up', subject: 'Following up on our conversation', body_html: '<p>Hi {{first_name}},</p><p>I wanted to follow up on...</p>', category: 'follow_up', variables_json: '["first_name"]' },
      { name: 'Proposal Sent', subject: 'Your proposal is ready', body_html: '<p>Hi {{first_name}},</p><p>Please find your proposal attached.</p>', category: 'proposal', variables_json: '["first_name"]' },
      { name: 'Meeting Confirmation', subject: 'Meeting confirmed: {{meeting_date}}', body_html: '<p>Hi {{first_name}},</p><p>This is to confirm our meeting on {{meeting_date}}.</p>', category: 'introduction', variables_json: '["first_name","meeting_date"]' },
      { name: 'Thank You', subject: 'Thank you for your purchase!', body_html: '<p>Hi {{first_name}},</p><p>Thank you for choosing us.</p>', category: 'thank_you', variables_json: '["first_name"]' },
    ];
    const insertTemplate = db.prepare(`INSERT OR IGNORE INTO crm_email_templates (name, subject, body_html, category, variables_json, is_shared) VALUES (?, ?, ?, ?, ?, 1)`);
    templates.forEach(t => insertTemplate.run(t.name, t.subject, t.body_html, t.category, t.variables_json));

    // ── CRM Routes ─────────────────────────────────────────
    const crmRoutes = {
      // Contacts
      'GET /api/crm/contacts': { auth: 'admin', fn: 'CrmController.contactsList' },
      'GET /api/crm/contacts/:id': { auth: 'admin', fn: 'CrmController.contactsGet' },
      'POST /api/crm/contacts': { auth: 'admin', fn: 'CrmController.contactsCreate' },
      'PUT /api/crm/contacts/:id': { auth: 'admin', fn: 'CrmController.contactsUpdate' },
      'DELETE /api/crm/contacts/:id': { auth: 'admin', fn: 'CrmController.contactsDelete' },
      'POST /api/crm/contacts/import': { auth: 'admin', fn: 'CrmController.contactsImport' },
      'GET /api/crm/contacts/export': { auth: 'admin', fn: 'CrmController.contactsExport' },
      'POST /api/crm/contacts/:id/tags': { auth: 'admin', fn: 'CrmController.contactsAddTag' },
      'DELETE /api/crm/contacts/:id/tags/:tag': { auth: 'admin', fn: 'CrmController.contactsRemoveTag' },

      // Companies
      'GET /api/crm/companies': { auth: 'admin', fn: 'CrmController.companiesList' },
      'POST /api/crm/companies': { auth: 'admin', fn: 'CrmController.companiesCreate' },
      'PUT /api/crm/companies/:id': { auth: 'admin', fn: 'CrmController.companiesUpdate' },
      'DELETE /api/crm/companies/:id': { auth: 'admin', fn: 'CrmController.companiesDelete' },

      // Deals
      'GET /api/crm/deals': { auth: 'admin', fn: 'CrmController.dealsList' },
      'GET /api/crm/deals/:id': { auth: 'admin', fn: 'CrmController.dealsGet' },
      'POST /api/crm/deals': { auth: 'admin', fn: 'CrmController.dealsCreate' },
      'PUT /api/crm/deals/:id': { auth: 'admin', fn: 'CrmController.dealsUpdate' },
      'DELETE /api/crm/deals/:id': { auth: 'admin', fn: 'CrmController.dealsDelete' },
      'POST /api/crm/deals/:id/stage': { auth: 'admin', fn: 'CrmController.dealsChangeStage' },
      'POST /api/crm/deals/:id/won': { auth: 'admin', fn: 'CrmController.dealsWon' },
      'POST /api/crm/deals/:id/lost': { auth: 'admin', fn: 'CrmController.dealsLost' },

      // Pipelines
      'GET /api/crm/pipelines': { auth: 'admin', fn: 'CrmController.pipelinesList' },
      'POST /api/crm/pipelines': { auth: 'admin', fn: 'CrmController.pipelinesCreate' },
      'PUT /api/crm/pipelines/:id': { auth: 'admin', fn: 'CrmController.pipelinesUpdate' },
      'GET /api/crm/pipelines/:id/stages': { auth: 'admin', fn: 'CrmController.pipelinesStages' },
      'POST /api/crm/pipelines/:id/stages': { auth: 'admin', fn: 'CrmController.pipelinesAddStage' },
      'PUT /api/crm/stages/:id': { auth: 'admin', fn: 'CrmController.pipelinesUpdateStage' },
      'DELETE /api/crm/stages/:id': { auth: 'admin', fn: 'CrmController.pipelinesDeleteStage' },

      // Activities
      'GET /api/crm/activities': { auth: 'admin', fn: 'CrmController.activitiesList' },
      'POST /api/crm/activities': { auth: 'admin', fn: 'CrmController.activitiesCreate' },
      'PUT /api/crm/activities/:id': { auth: 'admin', fn: 'CrmController.activitiesUpdate' },
      'DELETE /api/crm/activities/:id': { auth: 'admin', fn: 'CrmController.activitiesDelete' },
      'POST /api/crm/activities/:id/complete': { auth: 'admin', fn: 'CrmController.activitiesComplete' },

      // Notes
      'GET /api/crm/notes': { auth: 'admin', fn: 'CrmController.notesList' },
      'POST /api/crm/notes': { auth: 'admin', fn: 'CrmController.notesCreate' },
      'DELETE /api/crm/notes/:id': { auth: 'admin', fn: 'CrmController.notesDelete' },

      // Tags
      'GET /api/crm/tags': { auth: 'admin', fn: 'CrmController.tagsList' },
      'POST /api/crm/tags': { auth: 'admin', fn: 'CrmController.tagsCreate' },
      'PUT /api/crm/tags/:id': { auth: 'admin', fn: 'CrmController.tagsUpdate' },
      'DELETE /api/crm/tags/:id': { auth: 'admin', fn: 'CrmController.tagsDelete' },

      // Segments
      'GET /api/crm/segments': { auth: 'admin', fn: 'CrmController.segmentsList' },
      'POST /api/crm/segments': { auth: 'admin', fn: 'CrmController.segmentsCreate' },
      'PUT /api/crm/segments/:id': { auth: 'admin', fn: 'CrmController.segmentsUpdate' },
      'DELETE /api/crm/segments/:id': { auth: 'admin', fn: 'CrmController.segmentsDelete' },
      'GET /api/crm/segments/:id/contacts': { auth: 'admin', fn: 'CrmController.segmentsContacts' },

      // Lead Scoring
      'GET /api/crm/scoring/rules': { auth: 'admin', fn: 'CrmController.scoringRulesList' },
      'POST /api/crm/scoring/rules': { auth: 'admin', fn: 'CrmController.scoringRulesCreate' },
      'PUT /api/crm/scoring/rules/:id': { auth: 'admin', fn: 'CrmController.scoringRulesUpdate' },
      'DELETE /api/crm/scoring/rules/:id': { auth: 'admin', fn: 'CrmController.scoringRulesDelete' },
      'POST /api/crm/scoring/contacts/:contact_id/calculate': { auth: 'admin', fn: 'CrmController.scoringCalculate' },
      'GET /api/crm/scoring/contacts/:contact_id/history': { auth: 'admin', fn: 'CrmController.scoringHistory' },

      // Email Templates
      'GET /api/crm/templates': { auth: 'admin', fn: 'CrmController.templatesList' },
      'POST /api/crm/templates': { auth: 'admin', fn: 'CrmController.templatesCreate' },
      'PUT /api/crm/templates/:id': { auth: 'admin', fn: 'CrmController.templatesUpdate' },
      'DELETE /api/crm/templates/:id': { auth: 'admin', fn: 'CrmController.templatesDelete' },

      // Sequences
      'GET /api/crm/sequences': { auth: 'admin', fn: 'CrmController.sequencesList' },
      'POST /api/crm/sequences': { auth: 'admin', fn: 'CrmController.sequencesCreate' },
      'PUT /api/crm/sequences/:id': { auth: 'admin', fn: 'CrmController.sequencesUpdate' },
      'DELETE /api/crm/sequences/:id': { auth: 'admin', fn: 'CrmController.sequencesDelete' },
      'POST /api/crm/sequences/:id/enroll': { auth: 'admin', fn: 'CrmController.sequencesEnroll' },
      'POST /api/crm/sequences/:id/pause': { auth: 'admin', fn: 'CrmController.sequencesPause' },

      // Workflows
      'GET /api/crm/workflows': { auth: 'admin', fn: 'CrmController.workflowsList' },
      'POST /api/crm/workflows': { auth: 'admin', fn: 'CrmController.workflowsCreate' },
      'PUT /api/crm/workflows/:id': { auth: 'admin', fn: 'CrmController.workflowsUpdate' },
      'DELETE /api/crm/workflows/:id': { auth: 'admin', fn: 'CrmController.workflowsDelete' },
      'POST /api/crm/workflows/:id/test': { auth: 'admin', fn: 'CrmController.workflowsTest' },
      'GET /api/crm/workflows/:id/executions': { auth: 'admin', fn: 'CrmController.workflowsExecutions' },

      // Custom Fields
      'GET /api/crm/custom-fields': { auth: 'admin', fn: 'CrmController.customFieldsList' },
      'POST /api/crm/custom-fields': { auth: 'admin', fn: 'CrmController.customFieldsCreate' },
      'PUT /api/crm/custom-fields/:id': { auth: 'admin', fn: 'CrmController.customFieldsUpdate' },
      'DELETE /api/crm/custom-fields/:id': { auth: 'admin', fn: 'CrmController.customFieldsDelete' },

      // Tasks
      'GET /api/crm/tasks': { auth: 'admin', fn: 'CrmController.tasksList' },
      'POST /api/crm/tasks': { auth: 'admin', fn: 'CrmController.tasksCreate' },
      'PUT /api/crm/tasks/:id': { auth: 'admin', fn: 'CrmController.tasksUpdate' },
      'DELETE /api/crm/tasks/:id': { auth: 'admin', fn: 'CrmController.tasksDelete' },

      // Appointments
      'GET /api/crm/appointments': { auth: 'admin', fn: 'CrmController.appointmentsList' },
      'POST /api/crm/appointments': { auth: 'admin', fn: 'CrmController.appointmentsCreate' },
      'PUT /api/crm/appointments/:id': { auth: 'admin', fn: 'CrmController.appointmentsUpdate' },
      'DELETE /api/crm/appointments/:id': { auth: 'admin', fn: 'CrmController.appointmentsDelete' },

      // Targets & Forecasts
      'GET /api/crm/targets': { auth: 'admin', fn: 'CrmController.targetsList' },
      'POST /api/crm/targets': { auth: 'admin', fn: 'CrmController.targetsCreate' },
      'GET /api/crm/forecasts': { auth: 'admin', fn: 'CrmController.forecastsList' },
      'POST /api/crm/forecasts': { auth: 'admin', fn: 'CrmController.forecastsCreate' },

      // Dashboard
      'GET /api/crm/dashboard/stats': { auth: 'admin', fn: 'CrmController.dashboardStats' },
      'GET /api/crm/dashboard/pipeline-value': { auth: 'admin', fn: 'CrmController.pipelineValue' },
      'GET /api/crm/dashboard/leaderboard': { auth: 'admin', fn: 'CrmController.leaderboard' },

      // Timeline
      'GET /api/crm/timeline': { auth: 'admin', fn: 'CrmController.timelineList' },
    };

    const storeCrmRoute = db.prepare(`INSERT OR REPLACE INTO api_routes_stub (route, method, auth, fn) VALUES (?, ?, ?, ?)`);
    Object.entries(crmRoutes).forEach(([route, config]) => {
      const [method, path] = route.split(' ');
      storeCrmRoute.run(path, method, config.auth, config.fn);
    });

    // Store CRM stubs
    const crmStubs = {
      CrmController: {
        contactsList: `SELECT c.*, co.name as company_name, COUNT(DISTINCT d.id) as deals_count FROM crm_contacts c LEFT JOIN crm_companies co ON c.id = co.primary_contact_id LEFT JOIN crm_deals d ON c.id = d.contact_id WHERE ? ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
        contactsGet: `SELECT * FROM crm_contacts WHERE id = ?`,
        contactsCreate: `INSERT INTO crm_contacts (first_name, last_name, email, phone, company, source, lead_status, owner_user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        contactsUpdate: `UPDATE crm_contacts SET first_name = ?, last_name = ?, email = ?, phone = ?, company = ?, lead_status = ?, lead_score = ?, owner_user_id = ?, tags_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        contactsDelete: `DELETE FROM crm_contacts WHERE id = ?`,
        contactsImport: `INSERT INTO crm_contacts (first_name, last_name, email, phone, company, source) VALUES ?`,
        contactsExport: `SELECT * FROM crm_contacts ORDER BY created_at DESC`,
        contactsAddTag: `UPDATE crm_contacts SET tags_json = json_insert(COALESCE(tags_json, '[]'), '$.[#]', ?) WHERE id = ?`,
        contactsRemoveTag: `UPDATE crm_contacts SET tags_json = json_remove(tags_json, '$.' || json_extract(tags_json, '$[' || ? || ']')) WHERE id = ?`,
        companiesList: `SELECT co.*, COUNT(DISTINCT c.id) as contacts_count FROM crm_companies co LEFT JOIN crm_contacts c ON co.id = c.company_id GROUP BY co.id ORDER BY co.name LIMIT ? OFFSET ?`,
        companiesCreate: `INSERT INTO crm_companies (name, domain, industry, size, country, website, primary_contact_id) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        companiesUpdate: `UPDATE crm_companies SET name = ?, industry = ?, size = ?, country = ?, website = ? WHERE id = ?`,
        companiesDelete: `DELETE FROM crm_companies WHERE id = ?`,
        dealsList: `SELECT d.*, c.first_name, c.last_name, co.name as company_name, s.name as stage_name FROM crm_deals d LEFT JOIN crm_contacts c ON d.contact_id = c.id LEFT JOIN crm_companies co ON d.company_id = co.id LEFT JOIN crm_pipeline_stages s ON d.stage_id = s.id ORDER BY d.position, d.created_at DESC LIMIT ? OFFSET ?`,
        dealsGet: `SELECT * FROM crm_deals WHERE id = ?`,
        dealsCreate: `INSERT INTO crm_deals (name, contact_id, company_id, pipeline_id, stage_id, amount_cents, currency, expected_close_date, assigned_to, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        dealsUpdate: `UPDATE crm_deals SET name = ?, amount_cents = ?, probability = ?, expected_close_date = ?, next_step = ?, position = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        dealsDelete: `DELETE FROM crm_deals WHERE id = ?`,
        dealsChangeStage: `UPDATE crm_deals SET stage_id = ?, probability = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        dealsWon: `UPDATE crm_deals SET status = 'won', closed_at = CURRENT_TIMESTAMP, stage_id = (SELECT id FROM crm_pipeline_stages WHERE is_won_stage = 1 LIMIT 1), probability = 100 WHERE id = ?`,
        dealsLost: `UPDATE crm_deals SET status = 'lost', closed_at = CURRENT_TIMESTAMP, stage_id = (SELECT id FROM crm_pipeline_stages WHERE is_lost_stage = 1 LIMIT 1), probability = 0, lost_reason = ?, lost_to_competitor = ? WHERE id = ?`,
        pipelinesList: `SELECT * FROM crm_pipelines ORDER BY is_default DESC, display_order`,
        pipelinesCreate: `INSERT INTO crm_pipelines (name, description, is_default) VALUES (?, ?, ?)`,
        pipelinesUpdate: `UPDATE crm_pipelines SET name = ?, description = ?, display_order = ? WHERE id = ?`,
        pipelinesStages: `SELECT * FROM crm_pipeline_stages WHERE pipeline_id = ? ORDER BY display_order`,
        pipelinesAddStage: `INSERT INTO crm_pipeline_stages (pipeline_id, name, probability, color, display_order) VALUES (?, ?, ?, ?, ?)`,
        pipelinesUpdateStage: `UPDATE crm_pipeline_stages SET name = ?, probability = ?, color = ?, display_order = ? WHERE id = ?`,
        pipelinesDeleteStage: `DELETE FROM crm_pipeline_stages WHERE id = ?`,
        activitiesList: `SELECT a.*, c.first_name, c.last_name FROM crm_activities a LEFT JOIN crm_contacts c ON a.contact_id = c.id ORDER BY a.due_date DESC LIMIT ? OFFSET ?`,
        activitiesCreate: `INSERT INTO crm_activities (type, subject, description, contact_id, deal_id, due_date, status, priority, assigned_to, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        activitiesUpdate: `UPDATE crm_activities SET status = ?, priority = ?, due_date = ? WHERE id = ?`,
        activitiesDelete: `DELETE FROM crm_activities WHERE id = ?`,
        activitiesComplete: `UPDATE crm_activities SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?`,
        notesList: `SELECT * FROM crm_notes WHERE ? ORDER BY pinned DESC, created_at DESC`,
        notesCreate: `INSERT INTO crm_notes (contact_id, deal_id, content, created_by) VALUES (?, ?, ?, ?)`,
        notesDelete: `DELETE FROM crm_notes WHERE id = ?`,
        tagsList: `SELECT t.*, COUNT(c.id) as contact_count FROM crm_tags t LEFT JOIN crm_contacts c ON json_extract(c.tags_json, '$') LIKE '%' || t.name || '%' GROUP BY t.id ORDER BY t.name`,
        tagsCreate: `INSERT INTO crm_tags (name, color) VALUES (?, ?)`,
        tagsUpdate: `UPDATE crm_tags SET name = ?, color = ? WHERE id = ?`,
        tagsDelete: `DELETE FROM crm_tags WHERE id = ?`,
        segmentsList: `SELECT * FROM crm_segments ORDER BY created_at DESC`,
        segmentsCreate: `INSERT INTO crm_segments (name, filters_json, created_by) VALUES (?, ?, ?)`,
        segmentsUpdate: `UPDATE crm_segments SET name = ?, filters_json = ?, last_refreshed_at = CURRENT_TIMESTAMP, contact_count = ? WHERE id = ?`,
        segmentsDelete: `DELETE FROM crm_segments WHERE id = ?`,
        segmentsContacts: `SELECT c.* FROM crm_contacts c WHERE ? LIMIT ?`,
        scoringRulesList: `SELECT * FROM crm_lead_scoring_rules ORDER BY score_change DESC`,
        scoringRulesCreate: `INSERT INTO crm_lead_scoring_rules (name, trigger_event, condition_json, score_change, cooldown_hours) VALUES (?, ?, ?, ?, ?)`,
        scoringRulesUpdate: `UPDATE crm_lead_scoring_rules SET score_change = ?, is_active = ? WHERE id = ?`,
        scoringRulesDelete: `DELETE FROM crm_lead_scoring_rules WHERE id = ?`,
        scoringCalculate: `SELECT SUM(score_change) as new_score FROM crm_lead_score_history WHERE contact_id = ?`,
        scoringHistory: `SELECT * FROM crm_lead_score_history WHERE contact_id = ? ORDER BY created_at DESC LIMIT 50`,
        templatesList: `SELECT * FROM crm_email_templates ORDER BY category, name`,
        templatesCreate: `INSERT INTO crm_email_templates (name, subject, body_html, body_text, category, variables_json, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        templatesUpdate: `UPDATE crm_email_templates SET name = ?, subject = ?, body_html = ?, category = ? WHERE id = ?`,
        templatesDelete: `DELETE FROM crm_email_templates WHERE id = ?`,
        sequencesList: `SELECT * FROM crm_email_sequences ORDER BY created_at DESC`,
        sequencesCreate: `INSERT INTO crm_email_sequences (name, trigger_event, trigger_filter_json, steps_json, created_by) VALUES (?, ?, ?, ?, ?)`,
        sequencesUpdate: `UPDATE crm_email_sequences SET name = ?, steps_json = ?, status = ? WHERE id = ?`,
        sequencesDelete: `DELETE FROM crm_email_sequences WHERE id = ?`,
        sequencesEnroll: `INSERT INTO crm_sequence_enrollments (sequence_id, contact_id, status, next_send_at) VALUES (?, ?, 'active', ?)`,
        sequencesPause: `UPDATE crm_email_sequences SET status = 'paused' WHERE id = ?`,
        workflowsList: `SELECT * FROM crm_workflows ORDER BY created_at DESC`,
        workflowsCreate: `INSERT INTO crm_workflows (name, description, trigger_type, trigger_config_json, conditions_json, actions_json, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        workflowsUpdate: `UPDATE crm_workflows SET name = ?, trigger_config_json = ?, actions_json = ?, is_active = ? WHERE id = ?`,
        workflowsDelete: `DELETE FROM crm_workflows WHERE id = ?`,
        workflowsTest: `SELECT * FROM crm_workflows WHERE id = ?`,
        workflowsExecutions: `SELECT * FROM crm_workflow_executions WHERE workflow_id = ? ORDER BY started_at DESC LIMIT 50`,
        customFieldsList: `SELECT * FROM crm_custom_fields WHERE entity_type = ? ORDER BY display_order`,
        customFieldsCreate: `INSERT INTO crm_custom_fields (entity_type, name, label, field_type, options_json, is_required) VALUES (?, ?, ?, ?, ?, ?)`,
        customFieldsUpdate: `UPDATE crm_custom_fields SET label = ?, field_type = ?, options_json = ? WHERE id = ?`,
        customFieldsDelete: `DELETE FROM crm_custom_fields WHERE id = ?`,
        tasksList: `SELECT t.*, c.first_name, c.last_name FROM crm_tasks t LEFT JOIN crm_contacts c ON t.contact_id = c.id ORDER BY t.due_date ASC LIMIT ? OFFSET ?`,
        tasksCreate: `INSERT INTO crm_tasks (title, description, contact_id, due_date, priority, assigned_to, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        tasksUpdate: `UPDATE crm_tasks SET status = ?, priority = ?, due_date = ? WHERE id = ?`,
        tasksDelete: `DELETE FROM crm_tasks WHERE id = ?`,
        appointmentsList: `SELECT * FROM crm_appointments WHERE start_time BETWEEN ? AND ? ORDER BY start_time`,
        appointmentsCreate: `INSERT INTO crm_appointments (title, description, type, contact_id, start_time, end_time, location, meeting_url, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        appointmentsUpdate: `UPDATE crm_appointments SET status = ?, notes = ?, outcome = ? WHERE id = ?`,
        appointmentsDelete: `DELETE FROM crm_appointments WHERE id = ?`,
        targetsList: `SELECT * FROM crm_sales_targets ORDER BY period_start DESC`,
        targetsCreate: `INSERT INTO crm_sales_targets (user_id, period_type, period_start, period_end, target_amount_cents, currency, target_deals) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        forecastsList: `SELECT * FROM crm_forecasts ORDER BY period_start DESC`,
        forecastsCreate: `INSERT INTO crm_forecasts (name, period_type, period_start, period_end, forecast_amount_cents, best_case_cents, worst_case_cents, committed_cents) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        dashboardStats: `SELECT (SELECT COUNT(*) FROM crm_contacts) as total_contacts, (SELECT COUNT(*) FROM crm_deals WHERE status = 'open') as open_deals, (SELECT COALESCE(SUM(amount_cents), 0) FROM crm_deals WHERE status = 'open') as pipeline_value, (SELECT COALESCE(SUM(amount_cents), 0) FROM crm_deals WHERE status = 'won' AND closed_at >= ?) as won_value`,
        pipelineValue: `SELECT s.name as stage_name, s.color, COUNT(d.id) as deal_count, COALESCE(SUM(d.amount_cents), 0) as total_value, COALESCE(SUM(d.amount_cents * d.probability / 100), 0) as weighted_value FROM crm_pipeline_stages s LEFT JOIN crm_deals d ON s.id = d.stage_id AND d.status = 'open' GROUP BY s.id ORDER BY s.display_order`,
        leaderboard: `SELECT owner_user_id, COUNT(*) as deal_count, SUM(amount_cents) as total_value, SUM(CASE WHEN status = 'won' THEN amount_cents ELSE 0 END) as won_value FROM crm_deals WHERE created_at >= ? GROUP BY owner_user_id ORDER BY won_value DESC LIMIT 10`,
        timelineList: `SELECT t.*, c.first_name, c.last_name FROM crm_timeline t LEFT JOIN crm_contacts c ON t.entity_type = 'contact' AND t.entity_id = c.id WHERE (t.entity_type = ? AND t.entity_id = ?) ORDER BY t.created_at DESC LIMIT ?`,
      },
    };

    for (const [controller, methods] of Object.entries(crmStubs)) {
      for (const [method, sql] of Object.entries(methods)) {
        await db.run(`INSERT OR REPLACE INTO code_stubs (name, code, type) VALUES (?, ?, ?)`,
          `${controller}.${method}`, sql, 'crm');
      }
    }

    return {
      crm: Object.keys(crmRoutes).length,
      pipelines: 1,
      stages: stages.length,
      tags: tags.length,
      scoringRules: scoringRules.length,
      templates: templates.length,
    };
  }
};
