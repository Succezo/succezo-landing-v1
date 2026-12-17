// ============================================================================
// BookMe Landing Platform — CRM Customization Patch
// Full no-code CRM admin: fields, pipelines, stages, segments, custom objects,
// automation, scoring, tags, notes, reminders, tasks, activities, filters
// ============================================================================

const fs = require('fs');
const path = require('path');

module.exports = {

  // --------------------------------------------------------------------------
  // DATABASE SCHEMA
  // --------------------------------------------------------------------------
  schema: `
    -- Custom fields per entity type
    CREATE TABLE IF NOT EXISTS custom_field_definitions (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      entity_type TEXT NOT NULL,
      field_name TEXT NOT NULL,
      field_key TEXT NOT NULL,
      field_type TEXT NOT NULL,
      field_options TEXT DEFAULT '{}',
      required INTEGER DEFAULT 0,
      default_value TEXT,
      placeholder TEXT,
      help_text TEXT,
      validation_rules TEXT DEFAULT '{}',
      display_order INTEGER DEFAULT 0,
      show_in_list INTEGER DEFAULT 0,
      show_in_card INTEGER DEFAULT 1,
      searchable INTEGER DEFAULT 0,
      filterable INTEGER DEFAULT 1,
      unique_field INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_cfd_page_entity ON custom_field_definitions(page_id, entity_type);
    CREATE INDEX IF NOT EXISTS idx_cfd_key ON custom_field_definitions(field_key);

    -- Custom field values (EAV)
    CREATE TABLE IF NOT EXISTS custom_field_values (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      field_id TEXT NOT NULL,
      value TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(entity_type, entity_id, field_id)
    );

    CREATE INDEX IF NOT EXISTS idx_cfv_entity ON custom_field_values(entity_type, entity_id);
    CREATE INDEX IF NOT EXISTS idx_cfv_field ON custom_field_values(field_id);

    -- Pipelines
    CREATE TABLE IF NOT EXISTS pipelines (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      entity_type TEXT DEFAULT 'deal',
      description TEXT DEFAULT '',
      is_default INTEGER DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      probability_method TEXT DEFAULT 'stage',
      display_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_pipelines_page ON pipelines(page_id);

    -- Pipeline stages
    CREATE TABLE IF NOT EXISTS pipeline_stages (
      id TEXT PRIMARY KEY,
      pipeline_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      color TEXT DEFAULT '#3B82F6',
      probability INTEGER DEFAULT 50,
      stage_order INTEGER DEFAULT 0,
      stage_type TEXT DEFAULT 'open',
      auto_actions TEXT DEFAULT '[]',
      required_fields TEXT DEFAULT '[]',
      sla_hours INTEGER,
      trigger_alerts INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_stages_pipeline ON pipeline_stages(pipeline_id);

    -- Deals
    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      pipeline_id TEXT NOT NULL,
      stage_id TEXT NOT NULL,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT,
      customer_phone TEXT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      value REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      probability INTEGER DEFAULT 50,
      expected_close_date TEXT,
      closed_at TEXT,
      source TEXT,
      source_details TEXT DEFAULT '{}',
      assigned_to TEXT,
      team_id TEXT,
      tags TEXT DEFAULT '[]',
      priority TEXT DEFAULT 'medium',
      lost_reason TEXT,
      won_reason TEXT,
      position INTEGER DEFAULT 0,
      custom_fields TEXT DEFAULT '{}',
      metadata TEXT DEFAULT '{}',
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(stage_id);
    CREATE INDEX IF NOT EXISTS idx_deals_customer ON deals(customer_id);
    CREATE INDEX IF NOT EXISTS idx_deals_page ON deals(page_id);

    -- Deal activities
    CREATE TABLE IF NOT EXISTS deal_activities (
      id TEXT PRIMARY KEY,
      deal_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      from_stage_id TEXT,
      to_stage_id TEXT,
      performed_by TEXT,
      metadata TEXT DEFAULT '{}',
      scheduled_at TEXT,
      completed_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_activities_deal ON deal_activities(deal_id);

    -- Tasks
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      type TEXT DEFAULT 'general',
      related_entity_type TEXT,
      related_entity_id TEXT,
      assigned_to TEXT,
      assigned_by TEXT,
      team_id TEXT,
      priority TEXT DEFAULT 'normal',
      status TEXT DEFAULT 'pending',
      due_date TEXT,
      due_time TEXT,
      reminder_at TEXT,
      completed_at TEXT,
      tags TEXT DEFAULT '[]',
      custom_fields TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to, status);
    CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);

    -- Segments
    CREATE TABLE IF NOT EXISTS segments (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      entity_type TEXT DEFAULT 'customer',
      description TEXT DEFAULT '',
      filter_rules TEXT DEFAULT '[]',
      match_type TEXT DEFAULT 'all',
      is_dynamic INTEGER DEFAULT 1,
      cached_count INTEGER DEFAULT 0,
      last_calculated_at TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Segment members
    CREATE TABLE IF NOT EXISTS segment_members (
      id TEXT PRIMARY KEY,
      segment_id TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      added_at TEXT DEFAULT (datetime('now')),
      UNIQUE(segment_id, entity_id)
    );

    CREATE INDEX IF NOT EXISTS idx_seg_members_seg ON segment_members(segment_id);

    -- Tags
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      slug TEXT,
      color TEXT DEFAULT '#6B7280',
      entity_type TEXT DEFAULT 'all',
      description TEXT DEFAULT '',
      auto_apply_rules TEXT DEFAULT '{}',
      count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_tags_page ON tags(page_id);

    -- Tag assignments
    CREATE TABLE IF NOT EXISTS tag_assignments (
      id TEXT PRIMARY KEY,
      tag_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      assigned_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(tag_id, entity_type, entity_id)
    );

    CREATE INDEX IF NOT EXISTS idx_tag_assign ON tag_assignments(entity_type, entity_id);

    -- Custom entities
    CREATE TABLE IF NOT EXISTS custom_entities (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      plural_name TEXT,
      icon TEXT DEFAULT '📦',
      description TEXT DEFAULT '',
      fields TEXT DEFAULT '[]',
      views TEXT DEFAULT '{}',
      permissions TEXT DEFAULT '{}',
      settings TEXT DEFAULT '{}',
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Custom entity records
    CREATE TABLE IF NOT EXISTS custom_entity_records (
      id TEXT PRIMARY KEY,
      entity_id TEXT NOT NULL,
      page_id TEXT,
      data TEXT DEFAULT '{}',
      tags TEXT DEFAULT '[]',
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_cer_entity ON custom_entity_records(entity_id);

    -- Lead scoring
    CREATE TABLE IF NOT EXISTS lead_scoring_rules (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      rules TEXT DEFAULT '[]',
      actions TEXT DEFAULT '[]',
      enabled INTEGER DEFAULT 1,
      priority INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Lead scores
    CREATE TABLE IF NOT EXISTS lead_scores (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      page_id TEXT,
      score INTEGER DEFAULT 0,
      last_calculated_at TEXT,
      factors TEXT DEFAULT '{}',
      trend TEXT DEFAULT 'stable',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_ls_cust_page ON lead_scores(customer_id, page_id);

    -- Saved filters
    CREATE TABLE IF NOT EXISTS saved_filters (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      user_id TEXT,
      name TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      filter_data TEXT DEFAULT '{}',
      is_shared INTEGER DEFAULT 0,
      is_default INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Notes
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      related_entity_type TEXT NOT NULL,
      related_entity_id TEXT NOT NULL,
      title TEXT,
      content TEXT NOT NULL,
      is_pinned INTEGER DEFAULT 0,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_notes_entity ON notes(related_entity_type, related_entity_id);

    -- Reminders
    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      page_id TEXT,
      related_entity_type TEXT,
      related_entity_id TEXT,
      type TEXT DEFAULT 'follow_up',
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      remind_at TEXT NOT NULL,
      notified INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      assigned_to TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(assigned_to, remind_at);
  `,

  // --------------------------------------------------------------------------
  // SEED DATA
  // --------------------------------------------------------------------------
  seed: async (app, db) => {
    const stmt = db.prepare;
    const exec = db.exec.bind(db);

    try {
      // Seed default pipeline + stages
      const pipelineId = uuidv4();
      exec(`
        INSERT OR IGNORE INTO pipelines (id, page_id, name, entity_type, description, is_default, currency, display_order, active)
        VALUES (?, '', 'Sales Pipeline', 'deal', 'Main sales pipeline', 1, 'USD', 0, 1)
      `, [pipelineId]);

      const stages = [
        { name: 'New Lead', color: '#6366F1', probability: 10, type: 'open', order: 0 },
        { name: 'Qualified', color: '#3B82F6', probability: 30, type: 'open', order: 1 },
        { name: 'Proposal', color: '#F59E0B', probability: 60, type: 'open', order: 2 },
        { name: 'Negotiation', color: '#F97316', probability: 80, type: 'open', order: 3 },
        { name: 'Won', color: '#10B981', probability: 100, type: 'won', order: 4 },
        { name: 'Lost', color: '#EF4444', probability: 0, type: 'lost', order: 5 },
      ];

      for (const s of stages) {
        exec(`
          INSERT OR IGNORE INTO pipeline_stages (id, pipeline_id, name, color, probability, stage_type, stage_order, active)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        `, [uuidv4(), pipelineId, s.name, s.color, s.probability, s.type, s.order]);
      }

      // Seed scoring rules
      const scoringRules = [
        {
          name: 'High-Value Company',
          desc: 'Company has >50 employees',
          rules: JSON.stringify([{ field: 'company_size', operator: 'greater_than', value: 50 }]),
          points: 25,
        },
        {
          name: 'Decision Maker',
          desc: 'Contact is a decision maker',
          rules: JSON.stringify([{ field: 'job_title', operator: 'in', value: 'CEO,CTO,CFO,VP,Director' }]),
          points: 20,
        },
        {
          name: 'Engaged Contact',
          desc: 'Has opened 3+ emails',
          rules: JSON.stringify([{ field: 'email_opens', operator: 'greater_than', value: 3 }]),
          points: 15,
        },
        {
          name: 'Quick Response',
          desc: 'Responded within 1 hour',
          rules: JSON.stringify([{ field: 'response_time_hours', operator: 'less_than', value: 1 }]),
          points: 10,
        },
        {
          name: 'Warm Referral',
          desc: 'Came from referral',
          rules: JSON.stringify([{ field: 'source', operator: 'equals', value: 'referral' }]),
          points: 15,
        },
      ];

      for (const r of scoringRules) {
        exec(`
          INSERT OR IGNORE INTO lead_scoring_rules (id, page_id, name, description, rules, actions, enabled, priority)
          VALUES (?, '', ?, ?, ?, ?, 1, ?)
        `, [uuidv4(), r.name, r.desc, r.rules, JSON.stringify({ score: r.points, trend: 'up' }), scoringRules.indexOf(r)]);
      }

      // Seed tags
      const tagNames = ['Hot Lead', 'VIP', 'Returning', 'New', 'At-Risk', 'Follow-up', 'Newsletter', 'Prospect', 'Customer', 'Churned'];
      const tagColors = ['#EF4444', '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#F97316', '#06B6D4', '#6366F1', '#10B981', '#9CA3AF'];
      for (let i = 0; i < tagNames.length; i++) {
        exec(`
          INSERT OR IGNORE INTO tags (id, page_id, name, slug, color, entity_type, description)
          VALUES (?, '', ?, ?, ?, 'all', ?)
        `, [uuidv4(), tagNames[i], tagNames[i].toLowerCase().replace(/\s+/g, '-'), tagColors[i], `${tagNames[i]} tag`]);
      }

      // Seed sample deals
      const dealNames = [
        { title: 'Enterprise SaaS Deal', name: 'Acme Corp', value: 50000, stage: 0, priority: 'high', source: 'website' },
        { title: 'SMB Starter Plan', name: 'Beta LLC', value: 5000, stage: 1, priority: 'medium', source: 'referral' },
        { title: 'Custom Integration', name: 'Gamma Inc', value: 25000, stage: 2, priority: 'high', source: 'cold_outreach' },
        { title: 'Annual Contract', name: 'Delta Co', value: 15000, stage: 3, priority: 'medium', source: 'inbound' },
        { title: 'Starter Package', name: 'Epsilon Ltd', value: 3000, stage: 4, priority: 'low', source: 'website' },
        { title: 'Consulting Retainer', name: 'Zeta Group', value: 35000, stage: 1, priority: 'medium', source: 'partner' },
        { title: 'Platform License', name: 'Eta Systems', value: 8000, stage: 0, priority: 'low', source: 'inbound' },
        { title: 'Migration Project', name: 'Theta Tech', value: 22000, stage: 2, priority: 'high', source: 'referral' },
        { title: 'Support Package', name: 'Iota Inc', value: 1200, stage: 5, priority: 'low', source: 'cold_outreach' },
        { title: 'Team Upgrade', name: 'Kappa Ltd', value: 18000, stage: 3, priority: 'medium', source: 'website' },
      ];

      const stageRows = exec(`SELECT id FROM pipeline_stages WHERE pipeline_id = ?`, [pipelineId]).rows;
      for (let i = 0; i < dealNames.length; i++) {
        const d = dealNames[i];
        const stageId = stageRows[d.stage] ? stageRows[d.stage].id : null;
        if (!stageId) continue;
        exec(`
          INSERT OR IGNORE INTO deals (id, page_id, pipeline_id, stage_id, customer_name, customer_email, title, value, currency, priority, source, position)
          VALUES (?, '', ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?)
        `, [uuidv4(), pipelineId, stageId, d.name, `${d.name.toLowerCase().replace(/\s+/g, '.')}@example.com`, d.title, d.value, d.priority, d.source, i * 10]);
      }

      console.log('[crm-customization] Seed data inserted successfully');
    } catch (err) {
      console.error('[crm-customization] Seed error:', err.message);
    }
  },

  // --------------------------------------------------------------------------
  // INITIALIZATION — API Routes & Helpers
  // --------------------------------------------------------------------------
  init: (app, db, uuidv4, auth, audit, sendEmail, sendWhatsApp, broadcast) => {

    // =====================================================================
    // HELPERS
    // =====================================================================

    const q = (sql, params = []) => db.prepare(sql).all(params);
    const q1 = (sql, params = []) => db.prepare(sql).get(params);
    const ex = (sql, params = []) => db.prepare(sql).run(params);

    /**
     * Generate URL-safe slug from a string
     */
    function generateFieldKey(name) {
      return name.toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
    }

    /**
     * Validate a value against a field's validation_rules JSON
     */
    function validateCustomFieldValue(field, value) {
      try {
        const rules = typeof field.validation_rules === 'string'
          ? JSON.parse(field.validation_rules) : (field.validation_rules || {});
        if (field.required && (value === undefined || value === null || String(value).trim() === '')) {
          return { valid: false, error: `${field.field_name} is required` };
        }
        if (rules.min_length && String(value).length < rules.min_length) {
          return { valid: false, error: `Minimum length is ${rules.min_length}` };
        }
        if (rules.max_length && String(value).length > rules.max_length) {
          return { valid: false, error: `Maximum length is ${rules.max_length}` };
        }
        if (rules.pattern && !new RegExp(rules.pattern).test(value)) {
          return { valid: false, error: rules.error_message || 'Invalid format' };
        }
        return { valid: true };
      } catch {
        return { valid: true };
      }
    }

    /**
     * Evaluate filter rules against an entity's data + custom field values.
     * rules: array of { field, operator, value } or { type:'group', logic:'AND'|'OR', rules:[] }
     */
    function evaluateFilter(rules, entity, customFieldValues = {}) {
      if (!rules || !Array.isArray(rules)) return true;

      function matches(rule) {
        if (rule.type === 'group') {
          const sub = rule.rules.map(matches);
          return rule.logic === 'OR' ? sub.some(Boolean) : sub.every(Boolean);
        }
        let val;
        if (rule.field.startsWith('cf_')) {
          val = customFieldValues[rule.field];
        } else if (entity.hasOwnProperty(rule.field)) {
          val = entity[rule.field];
        } else {
          return rule.operator === 'is_empty';
        }

        switch (rule.operator) {
          case 'equals': return String(val) === String(rule.value);
          case 'not_equals': return String(val) !== String(rule.value);
          case 'contains': return String(val).toLowerCase().includes(String(rule.value).toLowerCase());
          case 'not_contains': return !String(val).toLowerCase().includes(String(rule.value).toLowerCase());
          case 'starts_with': return String(val).toLowerCase().startsWith(String(rule.value).toLowerCase());
          case 'ends_with': return String(val).toLowerCase().endsWith(String(rule.value).toLowerCase());
          case 'greater_than': return parseFloat(val) > parseFloat(rule.value);
          case 'less_than': return parseFloat(val) < parseFloat(rule.value);
          case 'between': {
            const [lo, hi] = rule.value.split(',').map(Number);
            return parseFloat(val) >= lo && parseFloat(val) <= hi;
          }
          case 'in': return rule.value.split(',').map(s => s.trim()).includes(String(val));
          case 'not_in': return !rule.value.split(',').map(s => s.trim()).includes(String(val));
          case 'includes': return String(val).split(',').map(s => s.trim()).includes(String(rule.value));
          case 'excludes': return !String(val).split(',').map(s => s.trim()).includes(String(rule.value));
          case 'is_empty': return !val || String(val).trim() === '';
          case 'is_not_empty': return val && String(val).trim() !== '';
          default: return true;
        }
      }

      return rules.every(matches);
    }

    /**
     * Convert JSON filter rules to SQL WHERE clause
     */
    function parseSegmentRules(rules, alias = 'c') {
      if (!rules || !Array.isArray(rules) || rules.length === 0) return '';

      function buildClause(rule) {
        if (rule.type === 'group') {
          const clauses = rule.rules.map(buildClause).filter(Boolean);
          if (!clauses.length) return '';
          const logic = rule.logic === 'OR' ? ' OR ' : ' AND ';
          return `(${clauses.join(logic)})`;
        }
        const f = rule.field;
        const v = rule.value;
        const a = alias;
        switch (rule.operator) {
          case 'equals': return `${a}."${f}" = '${String(v).replace(/'/g, "''")}'`;
          case 'not_equals': return `${a}."${f}" != '${String(v).replace(/'/g, "''")}'`;
          case 'contains': return `LOWER(${a}."${f}") LIKE '%${String(v).toLowerCase().replace(/'/g, "''")}%'`;
          case 'starts_with': return `LOWER(${a}."${f}") LIKE '${String(v).toLowerCase().replace(/'/g, "''")}%'`;
          case 'greater_than': return `${a}."${f}" > ${v}`;
          case 'less_than': return `${a}."${f}" < ${v}`;
          case 'is_empty': return `(${a}."${f}" IS NULL OR ${a}."${f}" = '')`;
          case 'is_not_empty': return `(${a}."${f}" IS NOT NULL AND ${a}."${f}" != '')`;
          default: return '1=1';
        }
      }

      const clauses = rules.map(buildClause).filter(Boolean);
      return clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    }

    /**
     * Calculate lead score for a customer by applying all enabled scoring rules
     */
    async function calculateLeadScore(customerId, pageId) {
      const rules = q(
        `SELECT * FROM lead_scoring_rules WHERE page_id = ? AND enabled = 1 ORDER BY priority ASC`,
        [pageId || '']
      );

      let totalScore = 0;
      const factors = {};
      let trend = 'stable';

      // Fetch customer context
      const customer = q1(`SELECT * FROM customers WHERE id = ?`, [customerId]);
      if (!customer) return null;

      // Gather deal context
      const deals = q(`SELECT * FROM deals WHERE customer_id = ?`, [customerId]);
      const dealCount = deals.length;
      const dealValue = deals.reduce((sum, d) => sum + (d.value || 0), 0);
      const wonDeals = deals.filter(d => d.status === 'won').length;

      // Gather note count
      const noteCount = q1(`SELECT COUNT(*) as cnt FROM notes WHERE related_entity_type = 'customer' AND related_entity_id = ?`, [customerId]).cnt;

      for (const rule of rules) {
        try {
          const ruleDef = typeof rule.rules === 'string' ? JSON.parse(rule.rules) : (rule.rules || []);
          const actions = typeof rule.actions === 'string' ? JSON.parse(rule.actions) : (rule.actions || {});
          const scoreDelta = actions.score || 0;

          let triggered = true;
          for (const cond of ruleDef) {
            let val;
            const field = cond.field;
            if (field === 'deal_count') val = dealCount;
            else if (field === 'deal_value') val = dealValue;
            else if (field === 'won_deals') val = wonDeals;
            else if (field === 'note_count') val = noteCount;
            else val = customer[field];

            if (val === undefined || val === null) { triggered = false; break; }

            switch (cond.operator) {
              case 'greater_than': if (!(parseFloat(val) > parseFloat(cond.value))) triggered = false; break;
              case 'less_than': if (!(parseFloat(val) < parseFloat(cond.value))) triggered = false; break;
              case 'equals': if (String(val) !== String(cond.value)) triggered = false; break;
              case 'not_equals': if (String(val) === String(cond.value)) triggered = false; break;
              case 'contains': if (!String(val).toLowerCase().includes(String(cond.value).toLowerCase())) triggered = false; break;
              default: triggered = false;
            }
            if (!triggered) break;
          }

          if (triggered) {
            totalScore += scoreDelta;
            factors[rule.name] = { delta: scoreDelta, triggered: true };
            if (actions.trend === 'up') trend = 'up';
            else if (actions.trend === 'down') trend = 'down';
          }
        } catch (e) {
          // skip malformed rule
        }
      }

      const existing = q1(`SELECT * FROM lead_scores WHERE customer_id = ? AND page_id = ?`, [customerId, pageId || '']);
      if (existing) {
        ex(`UPDATE lead_scores SET score = ?, factors = ?, trend = ?, last_calculated_at = datetime('now') WHERE id = ?`,
          [totalScore, JSON.stringify(factors), trend, existing.id]);
      } else {
        ex(`INSERT INTO lead_scores (id, customer_id, page_id, score, factors, trend, last_calculated_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`, [uuidv4(), customerId, pageId || '', totalScore, JSON.stringify(factors), trend]);
      }

      return { customer_id: customerId, score: totalScore, factors, trend };
    }

    /**
     * Move deal to a new stage — records activity, updates position, triggers actions
     */
    async function moveDealToStage(dealId, stageId, userId) {
      const deal = q1(`SELECT * FROM deals WHERE id = ?`, [dealId]);
      if (!deal) return null;
      const fromStage = deal.stage_id;

      // Reorder: place at end of new stage
      const maxPos = q1(`SELECT MAX(position) as m FROM deals WHERE stage_id = ?`, [stageId]).m || 0;

      ex(`UPDATE deals SET stage_id = ?, position = ?, updated_at = datetime('now') WHERE id = ?`,
        [stageId, maxPos + 10, dealId]);

      // Record activity
      if (fromStage !== stageId) {
        const stageInfo = q1(`SELECT name FROM pipeline_stages WHERE id = ?`, [stageId]);
        ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, from_stage_id, to_stage_id, performed_by)
            VALUES (?, ?, 'stage_change', ?, ?, ?, ?, ?)`,
          [uuidv4(), dealId, `Moved to ${stageInfo?.name || stageId}`,
           `Stage changed from ${fromStage} to ${stageId}`, fromStage, stageId, userId]);
      }

      // Trigger auto-actions on the new stage
      const stage = q1(`SELECT * FROM pipeline_stages WHERE id = ?`, [stageId]);
      if (stage && stage.auto_actions) {
        try {
          const actions = typeof stage.auto_actions === 'string' ? JSON.parse(stage.auto_actions) : stage.auto_actions;
          if (actions.length) await applyStageActions(actions, deal);
        } catch (e) { /* skip malformed actions */ }
      }

      return q1(`SELECT * FROM deals WHERE id = ?`, [dealId]);
    }

    /**
     * Execute stage-specific auto-actions
     */
    async function applyStageActions(actions, deal) {
      for (const action of actions) {
        try {
          if (action.type === 'send_email' && sendEmail) {
            await sendEmail({
              to: deal.customer_email,
              subject: action.subject || 'Update on your deal',
              body: action.body || '',
            });
          } else if (action.type === 'send_whatsapp' && sendWhatsApp) {
            await sendWhatsApp({
              to: deal.customer_phone,
              message: action.message || '',
            });
          } else if (action.type === 'broadcast' && broadcast) {
            await broadcast({
              channel: action.channel || 'crm',
              event: 'stage_update',
              data: { deal_id: deal.id, stage_id: action.stage_id },
            });
          } else if (action.type === 'create_task') {
            ex(`INSERT INTO tasks (id, page_id, title, description, type, related_entity_type, related_entity_id, assigned_to, status)
                VALUES (?, ?, ?, ?, 'follow_up', 'deal', ?, ?, 'pending')`,
              [uuidv4(), deal.page_id, action.task_title || 'Follow-up task',
               action.task_description || '', deal.id, deal.assigned_to]);
          }
        } catch (e) {
          console.error('[crm-customization] Stage action error:', e.message);
        }
      }
    }

    /**
     * Export segment members as CSV
     */
    function exportSegmentCSV(segmentId) {
      const segment = q1(`SELECT * FROM segments WHERE id = ?`, [segmentId]);
      if (!segment) return null;

      let members;
      if (segment.is_dynamic) {
        const sql = parseSegmentRules(JSON.parse(segment.filter_rules || '[]'), 'c');
        const baseQuery = `SELECT c.* FROM customers c ${sql}`;
        members = db.prepare(baseQuery).all();
      } else {
        members = db.prepare(`
          SELECT c.* FROM customers c
          INNER JOIN segment_members sm ON sm.entity_id = c.id
          WHERE sm.segment_id = ?
        `).all(segmentId);
      }

      if (!members.length) return '';

      const headers = Object.keys(members[0]);
      const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = [headers.map(escape).join(',')];
      for (const m of members) {
        rows.push(headers.map(h => escape(m[h])).join(','));
      }
      return rows.join('\n');
    }

    // =====================================================================
    // MIDDLEWARE
    // =====================================================================

    function authenticate(req, res, next) {
      try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          return res.status(401).json({ error: 'Authentication required' });
        }
        const token = authHeader.split(' ')[1];
        const decoded = auth.verifyToken(token);
        req.user = decoded;
        next();
      } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
      }
    }

    function getPageId(req) {
      return (req.body?.pageId || req.query.pageId || req.params.pageId || req.user?.pageId || '').trim();
    }

    // =====================================================================
    // ROUTES — Custom Fields
    // =====================================================================

    app.get('/api/crm/custom-fields/:entityType', authenticate, (req, res) => {
      try {
        const { entityType } = req.params;
        const pageId = getPageId(req);
        const fields = q(
          `SELECT * FROM custom_field_definitions WHERE entity_type = ? AND page_id = ? ORDER BY display_order ASC, field_name ASC`,
          [entityType, pageId]
        );
        fields.forEach(f => {
          f.field_options = JSON.parse(f.field_options || '{}');
          f.validation_rules = JSON.parse(f.validation_rules || '{}');
          f.required = !!f.required;
          f.show_in_list = !!f.show_in_list;
          f.show_in_card = !!f.show_in_card;
          f.searchable = !!f.searchable;
          f.filterable = !!f.filterable;
          f.unique_field = !!f.unique_field;
          f.active = !!f.active;
        });
        res.json({ success: true, fields });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/custom-fields', authenticate, (req, res) => {
      try {
        const body = req.body;
        const pageId = getPageId(req);
        const { entity_type, field_name, field_type, field_options, required, default_value,
                placeholder, help_text, validation_rules, display_order,
                show_in_list, show_in_card, searchable, filterable, unique_field } = body;

        if (!entity_type || !field_name || !field_type)
          return res.status(400).json({ error: 'entity_type, field_name, and field_type are required' });

        const field_key = generateFieldKey(field_name);
        const id = uuidv4();

        ex(`
          INSERT INTO custom_field_definitions
            (id, page_id, entity_type, field_name, field_key, field_type, field_options,
             required, default_value, placeholder, help_text, validation_rules,
             display_order, show_in_list, show_in_card, searchable, filterable, unique_field)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id, pageId, entity_type, field_name, field_key, field_type,
          JSON.stringify(field_options || {}),
          required ? 1 : 0, default_value || null, placeholder || null, help_text || null,
          JSON.stringify(validation_rules || {}),
          display_order || 0,
          show_in_list ? 1 : 0, show_in_card ? 1 : 0,
          searchable ? 1 : 0, filterable ? 1 : 0, unique_field ? 1 : 0
        ]);

        audit(auth.getUserId(req), 'custom_field_created', 'custom_field', id, { entity_type, field_name, field_type });
        res.json({ success: true, id, field_key });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/custom-fields/:id', authenticate, (req, res) => {
      try {
        const field = q1(`SELECT * FROM custom_field_definitions WHERE id = ?`, [req.params.id]);
        if (!field) return res.status(404).json({ error: 'Field not found' });

        const { field_name, field_type, field_options, required, default_value, placeholder,
                help_text, validation_rules, display_order, show_in_list, show_in_card,
                searchable, filterable, unique_field, active } = req.body;

        const updates = {};
        const sets = [];
        const vals = [];

        if (field_name !== undefined) { updates.field_name = field_name; updates.field_key = generateFieldKey(field_name); }
        if (field_type !== undefined) updates.field_type = field_type;
        if (field_options !== undefined) updates.field_options = JSON.stringify(field_options);
        if (required !== undefined) updates.required = required ? 1 : 0;
        if (default_value !== undefined) updates.default_value = default_value;
        if (placeholder !== undefined) updates.placeholder = placeholder;
        if (help_text !== undefined) updates.help_text = help_text;
        if (validation_rules !== undefined) updates.validation_rules = JSON.stringify(validation_rules);
        if (display_order !== undefined) updates.display_order = display_order;
        if (show_in_list !== undefined) updates.show_in_list = show_in_list ? 1 : 0;
        if (show_in_card !== undefined) updates.show_in_card = show_in_card ? 1 : 0;
        if (searchable !== undefined) updates.searchable = searchable ? 1 : 0;
        if (filterable !== undefined) updates.filterable = filterable ? 1 : 0;
        if (unique_field !== undefined) updates.unique_field = unique_field ? 1 : 0;
        if (active !== undefined) updates.active = active ? 1 : 0;

        for (const [k, v] of Object.entries(updates)) { sets.push(`${k} = ?`); vals.push(v); }
        if (!sets.length) return res.json({ success: true, field });

        vals.push(req.params.id);
        db.prepare(`UPDATE custom_field_definitions SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        audit(auth.getUserId(req), 'custom_field_updated', 'custom_field', req.params.id, updates);
        res.json({ success: true, field: q1(`SELECT * FROM custom_field_definitions WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/custom-fields/:id', authenticate, (req, res) => {
      try {
        const field = q1(`SELECT * FROM custom_field_definitions WHERE id = ?`, [req.params.id]);
        if (!field) return res.status(404).json({ error: 'Field not found' });

        ex('DELETE FROM custom_field_values WHERE field_id = ?', [req.params.id]);
        ex('DELETE FROM custom_field_definitions WHERE id = ?', [req.params.id]);

        audit(auth.getUserId(req), 'custom_field_deleted', 'custom_field', req.params.id, { field_name: field.field_name });
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/custom-fields/reorder', authenticate, (req, res) => {
      try {
        const { fields } = req.body;
        if (!Array.isArray(fields)) return res.status(400).json({ error: 'fields array required' });

        const t = db.prepare('BEGIN TRANSACTION');
        t.run();
        try {
          for (const f of fields) {
            db.prepare('UPDATE custom_field_definitions SET display_order = ? WHERE id = ?').run([f.display_order, f.id]);
          }
          t.run('COMMIT');
        } catch (e) {
          t.run('ROLLBACK');
          throw e;
        }

        audit(auth.getUserId(req), 'custom_fields_reordered', 'custom_field', null, { count: fields.length });
        res.json({ success: true, reordered: fields.length });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/custom-fields/:entityType/values/:entityId', authenticate, (req, res) => {
      try {
        const { entityType, entityId } = req.params;
        const values = q(
          `SELECT cfv.*, cfd.field_name, cfd.field_type FROM custom_field_values cfv
           INNER JOIN custom_field_definitions cfd ON cfd.id = cfv.field_id
           WHERE cfv.entity_type = ? AND cfv.entity_id = ?`,
          [entityType, entityId]
        );
        const parsed = {};
        values.forEach(v => { parsed[v.field_key || v.field_name] = v.value; });
        res.json({ success: true, values: parsed, raw: values });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/custom-fields/:entityType/values/:entityId', authenticate, (req, res) => {
      try {
        const { entityType, entityId } = req.params;
        const data = req.body.values || {};
        const pageId = getPageId(req);
        const fields = q(
          `SELECT * FROM custom_field_definitions WHERE entity_type = ? AND page_id = ? AND active = 1`,
          [entityType, pageId]
        );

        for (const field of fields) {
          if (data[field.field_key] !== undefined) {
            const validation = validateCustomFieldValue(field, data[field.field_key]);
            if (!validation.valid) return res.status(400).json({ error: validation.error });

            ex(`INSERT OR REPLACE INTO custom_field_values (id, entity_type, entity_id, field_id, value, updated_at)
                VALUES (?, ?, ?, ?, ?, datetime('now'))`,
              [uuidv4(), entityType, entityId, field.id, String(data[field.field_key])]);
          }
        }
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Pipelines & Stages
    // =====================================================================

    app.get('/api/crm/pipelines', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const includeStages = req.query.includeStages === 'true';
        let pipelines = q(
          `SELECT * FROM pipelines WHERE page_id = ? ORDER BY display_order ASC, created_at ASC`,
          [pageId]
        );
        pipelines = pipelines.map(p => {
          p.is_default = !!p.is_default;
          p.active = !!p.active;
          return p;
        });

        if (includeStages) {
          for (const p of pipelines) {
            p.stages = q(
              `SELECT * FROM pipeline_stages WHERE pipeline_id = ? ORDER BY stage_order ASC`,
              [p.id]
            ).map(s => {
              s.active = !!s.active;
              s.trigger_alerts = !!s.trigger_alerts;
              s.auto_actions = JSON.parse(s.auto_actions || '[]');
              s.required_fields = JSON.parse(s.required_fields || '[]');
              return s;
            });
          }
        }
        res.json({ success: true, pipelines });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/pipelines', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { name, entity_type, description, currency, probability_method } = req.body;
        if (!name) return res.status(400).json({ error: 'Name is required' });

        const id = uuidv4();
        const existing = q(`SELECT COUNT(*) as cnt FROM pipelines WHERE page_id = ?`, [pageId]).cnt;
        const isDefault = existing === 0 ? 1 : 0;

        ex(`
          INSERT INTO pipelines (id, page_id, name, entity_type, description, is_default, currency, probability_method, display_order, active)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `, [id, pageId, name, entity_type || 'deal', description || '', isDefault, currency || 'USD', probability_method || 'stage', existing]);

        audit(auth.getUserId(req), 'pipeline_created', 'pipeline', id, { name });
        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/pipelines/:id', authenticate, (req, res) => {
      try {
        const pipeline = q1(`SELECT * FROM pipelines WHERE id = ?`, [req.params.id]);
        if (!pipeline) return res.status(404).json({ error: 'Pipeline not found' });

        pipeline.is_default = !!pipeline.is_default;
        pipeline.active = !!pipeline.active;

        pipeline.stages = q(
          `SELECT * FROM pipeline_stages WHERE pipeline_id = ? ORDER BY stage_order ASC`,
          [req.params.id]
        ).map(s => {
          s.active = !!s.active;
          s.trigger_alerts = !!s.trigger_alerts;
          s.auto_actions = JSON.parse(s.auto_actions || '[]');
          s.required_fields = JSON.parse(s.required_fields || '[]');
          return s;
        });

        res.json({ success: true, pipeline });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/pipelines/:id', authenticate, (req, res) => {
      try {
        const pipeline = q1(`SELECT * FROM pipelines WHERE id = ?`, [req.params.id]);
        if (!pipeline) return res.status(404).json({ error: 'Pipeline not found' });

        const { name, description, is_default, currency, probability_method, active, display_order } = req.body;
        const sets = [], vals = [];
        if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (is_default !== undefined) { sets.push('is_default = ?'); vals.push(is_default ? 1 : 0); }
        if (currency !== undefined) { sets.push('currency = ?'); vals.push(currency); }
        if (probability_method !== undefined) { sets.push('probability_method = ?'); vals.push(probability_method); }
        if (active !== undefined) { sets.push('active = ?'); vals.push(active ? 1 : 0); }
        if (display_order !== undefined) { sets.push('display_order = ?'); vals.push(display_order); }
        if (!sets.length) return res.json({ success: true, pipeline });

        vals.push(req.params.id);
        db.prepare(`UPDATE pipelines SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        audit(auth.getUserId(req), 'pipeline_updated', 'pipeline', req.params.id, req.body);
        res.json({ success: true, pipeline: q1(`SELECT * FROM pipelines WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/pipelines/:id', authenticate, (req, res) => {
      try {
        const pipeline = q1(`SELECT * FROM pipelines WHERE id = ?`, [req.params.id]);
        if (!pipeline) return res.status(404).json({ error: 'Pipeline not found' });
        if (pipeline.is_default) return res.status(400).json({ error: 'Cannot delete default pipeline' });

        const stageIds = q(`SELECT id FROM pipeline_stages WHERE pipeline_id = ?`, [req.params.id]).map(s => s.id);
        if (stageIds.length) {
          ex(`DELETE FROM deals WHERE stage_id IN (${stageIds.map(() => '?').join(',')})`, stageIds);
          ex(`DELETE FROM pipeline_stages WHERE pipeline_id = ?`, [req.params.id]);
        }
        ex(`DELETE FROM deals WHERE pipeline_id = ?`, [req.params.id]);
        ex('DELETE FROM pipelines WHERE id = ?', [req.params.id]);

        audit(auth.getUserId(req), 'pipeline_deleted', 'pipeline', req.params.id, { name: pipeline.name });
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/pipelines/:pipelineId/stages', authenticate, (req, res) => {
      try {
        const { pipelineId } = req.params;
        const pipeline = q1(`SELECT id FROM pipelines WHERE id = ?`, [pipelineId]);
        if (!pipeline) return res.status(404).json({ error: 'Pipeline not found' });

        const { name, description, color, probability, stage_type, auto_actions, required_fields, sla_hours, trigger_alerts } = req.body;
        if (!name) return res.status(400).json({ error: 'Stage name is required' });

        const maxOrder = q1(`SELECT MAX(stage_order) as m FROM pipeline_stages WHERE pipeline_id = ?`, [pipelineId]).m || -1;
        const id = uuidv4();

        ex(`
          INSERT INTO pipeline_stages (id, pipeline_id, name, description, color, probability, stage_order, stage_type,
                                       auto_actions, required_fields, sla_hours, trigger_alerts, active)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `, [id, pipelineId, name, description || '', color || '#3B82F6', probability ?? 50, maxOrder + 1,
            stage_type || 'open', JSON.stringify(auto_actions || []), JSON.stringify(required_fields || []),
            sla_hours || null, trigger_alerts ? 1 : 0]);

        audit(auth.getUserId(req), 'stage_created', 'pipeline_stage', id, { pipelineId, name });
        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/pipelines/stages/:id', authenticate, (req, res) => {
      try {
        const stage = q1(`SELECT * FROM pipeline_stages WHERE id = ?`, [req.params.id]);
        if (!stage) return res.status(404).json({ error: 'Stage not found' });

        const { name, description, color, probability, stage_order, stage_type, auto_actions,
                required_fields, sla_hours, trigger_alerts, active } = req.body;
        const sets = [], vals = [];
        if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (color !== undefined) { sets.push('color = ?'); vals.push(color); }
        if (probability !== undefined) { sets.push('probability = ?'); vals.push(probability); }
        if (stage_order !== undefined) { sets.push('stage_order = ?'); vals.push(stage_order); }
        if (stage_type !== undefined) { sets.push('stage_type = ?'); vals.push(stage_type); }
        if (auto_actions !== undefined) { sets.push('auto_actions = ?'); vals.push(JSON.stringify(auto_actions)); }
        if (required_fields !== undefined) { sets.push('required_fields = ?'); vals.push(JSON.stringify(required_fields)); }
        if (sla_hours !== undefined) { sets.push('sla_hours = ?'); vals.push(sla_hours); }
        if (trigger_alerts !== undefined) { sets.push('trigger_alerts = ?'); vals.push(trigger_alerts ? 1 : 0); }
        if (active !== undefined) { sets.push('active = ?'); vals.push(active ? 1 : 0); }
        if (!sets.length) return res.json({ success: true, stage });

        vals.push(req.params.id);
        db.prepare(`UPDATE pipeline_stages SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        audit(auth.getUserId(req), 'stage_updated', 'pipeline_stage', req.params.id, req.body);
        res.json({ success: true, stage: q1(`SELECT * FROM pipeline_stages WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/pipelines/stages/:id', authenticate, (req, res) => {
      try {
        const stage = q1(`SELECT * FROM pipeline_stages WHERE id = ?`, [req.params.id]);
        if (!stage) return res.status(404).json({ error: 'Stage not found' });
        if (stage.stage_type === 'won' || stage.stage_type === 'lost') {
          return res.status(400).json({ error: 'Cannot delete terminal stages (won/lost)' });
        }

        const dealCount = q1(`SELECT COUNT(*) as cnt FROM deals WHERE stage_id = ?`, [req.params.id]).cnt;
        if (dealCount > 0) return res.status(400).json({ error: `Cannot delete: ${dealCount} deals in this stage` });

        ex('DELETE FROM pipeline_stages WHERE id = ?', [req.params.id]);
        audit(auth.getUserId(req), 'stage_deleted', 'pipeline_stage', req.params.id, { name: stage.name });
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/pipelines/:id/reorder-stages', authenticate, (req, res) => {
      try {
        const { stages } = req.body;
        if (!Array.isArray(stages)) return res.status(400).json({ error: 'stages array required' });

        const t = db.prepare('BEGIN TRANSACTION');
        t.run();
        try {
          for (let i = 0; i < stages.length; i++) {
            db.prepare('UPDATE pipeline_stages SET stage_order = ? WHERE id = ?').run([i, stages[i].id]);
          }
          t.run('COMMIT');
        } catch (e) {
          t.run('ROLLBACK');
          throw e;
        }

        audit(auth.getUserId(req), 'stages_reordered', 'pipeline', req.params.id, { count: stages.length });
        res.json({ success: true, reordered: stages.length });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Deals
    // =====================================================================

    app.get('/api/crm/deals', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        let sql = `SELECT d.*, c.name as customer, c.email as customer_email, c.phone as customer_phone
                   FROM deals d LEFT JOIN customers c ON c.id = d.customer_id WHERE d.page_id = ?`;
        const params = [pageId];
        const filters = [];

        if (req.query.pipeline_id) { filters.push('d.pipeline_id = ?'); params.push(req.query.pipeline_id); }
        if (req.query.stage_id) { filters.push('d.stage_id = ?'); params.push(req.query.stage_id); }
        if (req.query.assigned_to) { filters.push('d.assigned_to = ?'); params.push(req.query.assigned_to); }
        if (req.query.priority) { filters.push('d.priority = ?'); params.push(req.query.priority); }
        if (req.query.source) { filters.push('d.source = ?'); params.push(req.query.source); }
        if (req.query.status) { filters.push('d.status = ?'); params.push(req.query.status); }
        if (req.query.search) {
          filters.push('(d.title LIKE ? OR d.customer_name LIKE ?)');
          params.push(`%${req.query.search}%`, `%${req.query.search}%`);
        }
        if (req.query.min_value) { filters.push('d.value >= ?'); params.push(parseFloat(req.query.min_value)); }
        if (req.query.max_value) { filters.push('d.value <= ?'); params.push(parseFloat(req.query.max_value)); }
        if (req.query.tag_id) {
          sql = `SELECT d.*, c.name as customer, c.email as customer_email FROM deals d
                 LEFT JOIN customers c ON c.id = d.customer_id
                 INNER JOIN tag_assignments ta ON ta.entity_id = d.id AND ta.tag_id = ?
                 WHERE d.page_id = ?`;
          params.unshift(req.query.tag_id);
        }

        if (filters.length) sql += ' AND ' + filters.join(' AND ');

        const sortField = req.query.sort || 'created_at';
        const sortDir = (req.query.order || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        sql += ` ORDER BY d.${sortField} ${sortDir}`;

        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        sql += ' LIMIT ? OFFSET ?';
        params.push(limit, offset);

        let deals = db.prepare(sql).all(params);
        deals = deals.map(d => {
          d.tags = JSON.parse(d.tags || '[]');
          d.custom_fields = JSON.parse(d.custom_fields || '{}');
          d.metadata = JSON.parse(d.metadata || '{}');
          d.source_details = JSON.parse(d.source_details || '{}');
          return d;
        });

        const total = db.prepare(`SELECT COUNT(*) as cnt FROM deals d WHERE d.page_id = ? ${filters.length ? 'AND ' + filters.join(' AND ') : ''}`).get(...params.slice(0, -2)).cnt;

        res.json({ success: true, deals, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/deals', authenticate, (req, res) => {
      try {
        const body = req.body;
        const pageId = getPageId(req);
        const { pipeline_id, stage_id, customer_id, customer_name, customer_email, customer_phone,
                title, description, value, currency, probability, expected_close_date, source,
                source_details, assigned_to, team_id, tags, priority, custom_fields } = body;

        if (!pipeline_id || !stage_id || !customer_name || !title)
          return res.status(400).json({ error: 'pipeline_id, stage_id, customer_name, and title are required' });

        const maxPos = q1(`SELECT MAX(position) as m FROM deals WHERE stage_id = ?`, [stage_id]).m || 0;
        const id = uuidv4();

        ex(`
          INSERT INTO deals (id, page_id, pipeline_id, stage_id, customer_id, customer_name, customer_email,
            customer_phone, title, description, value, currency, probability, expected_close_date,
            source, source_details, assigned_to, team_id, tags, priority, position, custom_fields, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, pipeline_id, stage_id, customer_id || null, customer_name, customer_email || null,
            customer_phone || null, title, description || '', value || 0, currency || 'USD',
            probability || 50, expected_close_date || null, source || null,
            JSON.stringify(source_details || {}), assigned_to || null, team_id || null,
            JSON.stringify(tags || []), priority || 'medium', maxPos + 10,
            JSON.stringify(custom_fields || {}), auth.getUserId(req)]);

        const deal = q1(`SELECT * FROM deals WHERE id = ?`, [id]);
        ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, performed_by)
            VALUES (?, ?, 'created', ?, ?, ?)`,
          [uuidv4(), id, 'Deal created', `Deal "${title}" created`, auth.getUserId(req)]);

        audit(auth.getUserId(req), 'deal_created', 'deal', id, { title, value });
        res.json({ success: true, deal });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/deals/:id', authenticate, (req, res) => {
      try {
        const deal = q1(`
          SELECT d.*, c.name as customer_name_full, c.email as customer_email_full, c.phone as customer_phone_full,
                 p.name as pipeline_name, ps.name as stage_name, ps.color as stage_color, ps.probability as stage_probability
          FROM deals d
          LEFT JOIN customers c ON c.id = d.customer_id
          LEFT JOIN pipelines p ON p.id = d.pipeline_id
          LEFT JOIN pipeline_stages ps ON ps.id = d.stage_id
          WHERE d.id = ?
        `, [req.params.id]);
        if (!deal) return res.status(404).json({ error: 'Deal not found' });

        deal.tags = JSON.parse(deal.tags || '[]');
        deal.custom_fields = JSON.parse(deal.custom_fields || '{}');
        deal.metadata = JSON.parse(deal.metadata || '{}');

        const activities = q(`SELECT * FROM deal_activities WHERE deal_id = ? ORDER BY created_at DESC`, [req.params.id]);
        deal.activities = activities.map(a => ({ ...a, metadata: JSON.parse(a.metadata || '{}') }));

        res.json({ success: true, deal });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/deals/:id', authenticate, (req, res) => {
      try {
        const deal = q1(`SELECT * FROM deals WHERE id = ?`, [req.params.id]);
        if (!deal) return res.status(404).json({ error: 'Deal not found' });

        const { customer_name, customer_email, customer_phone, title, description, value, currency,
                probability, expected_close_date, source, source_details, assigned_to, team_id,
                tags, priority, custom_fields, lost_reason, won_reason, customer_id } = req.body;
        const sets = [], vals = [];

        if (customer_name !== undefined) { sets.push('customer_name = ?'); vals.push(customer_name); }
        if (customer_email !== undefined) { sets.push('customer_email = ?'); vals.push(customer_email); }
        if (customer_phone !== undefined) { sets.push('customer_phone = ?'); vals.push(customer_phone); }
        if (title !== undefined) { sets.push('title = ?'); vals.push(title); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (value !== undefined) { sets.push('value = ?'); vals.push(value); }
        if (currency !== undefined) { sets.push('currency = ?'); vals.push(currency); }
        if (probability !== undefined) { sets.push('probability = ?'); vals.push(probability); }
        if (expected_close_date !== undefined) { sets.push('expected_close_date = ?'); vals.push(expected_close_date); }
        if (source !== undefined) { sets.push('source = ?'); vals.push(source); }
        if (source_details !== undefined) { sets.push('source_details = ?'); vals.push(JSON.stringify(source_details)); }
        if (assigned_to !== undefined) { sets.push('assigned_to = ?'); vals.push(assigned_to); }
        if (team_id !== undefined) { sets.push('team_id = ?'); vals.push(team_id); }
        if (tags !== undefined) { sets.push('tags = ?'); vals.push(JSON.stringify(tags)); }
        if (priority !== undefined) { sets.push('priority = ?'); vals.push(priority); }
        if (custom_fields !== undefined) { sets.push('custom_fields = ?'); vals.push(JSON.stringify(custom_fields)); }
        if (lost_reason !== undefined) { sets.push('lost_reason = ?'); vals.push(lost_reason); }
        if (won_reason !== undefined) { sets.push('won_reason = ?'); vals.push(won_reason); }
        if (customer_id !== undefined) { sets.push('customer_id = ?'); vals.push(customer_id); }

        if (!sets.length) return res.json({ success: true, deal });

        sets.push('updated_at = datetime(\'now\')');
        vals.push(req.params.id);
        db.prepare(`UPDATE deals SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        audit(auth.getUserId(req), 'deal_updated', 'deal', req.params.id, req.body);
        res.json({ success: true, deal: q1(`SELECT * FROM deals WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/deals/:id', authenticate, (req, res) => {
      try {
        const deal = q1(`SELECT * FROM deals WHERE id = ?`, [req.params.id]);
        if (!deal) return res.status(404).json({ error: 'Deal not found' });

        ex('DELETE FROM deal_activities WHERE deal_id = ?', [req.params.id]);
        ex('DELETE FROM deals WHERE id = ?', [req.params.id]);

        audit(auth.getUserId(req), 'deal_deleted', 'deal', req.params.id, { title: deal.title });
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/deals/:id/stage', authenticate, (req, res) => {
      try {
        const { stage_id } = req.body;
        if (!stage_id) return res.status(400).json({ error: 'stage_id is required' });

        const stage = q1(`SELECT * FROM pipeline_stages WHERE id = ?`, [stage_id]);
        if (!stage) return res.status(404).json({ error: 'Stage not found' });

        const result = moveDealToStage(req.params.id, stage_id, auth.getUserId(req));
        if (!result) return res.status(404).json({ error: 'Deal not found' });

        if (stage.stage_type === 'won' || stage.stage_type === 'lost') {
          result.status = stage.stage_type;
          ex(`UPDATE deals SET status = ?, closed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
            [stage.stage_type, req.params.id]);
        }

        audit(auth.getUserId(req), 'deal_stage_changed', 'deal', req.params.id, { to_stage: stage_id });
        res.json({ success: true, deal: result });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/deals/:id/win', authenticate, (req, res) => {
      try {
        const deal = q1(`SELECT * FROM deals WHERE id = ?`, [req.params.id]);
        if (!deal) return res.status(404).json({ error: 'Deal not found' });

        const wonStage = q1(`SELECT id FROM pipeline_stages WHERE pipeline_id = ? AND stage_type = 'won' LIMIT 1`, [deal.pipeline_id]);
        if (!wonStage) return res.status(400).json({ error: 'No won stage in pipeline' });

        const { won_reason } = req.body;
        moveDealToStage(req.params.id, wonStage.id, auth.getUserId(req)).catch(() => {});

        ex(`UPDATE deals SET status = 'won', won_reason = ?, closed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
          [won_reason || null, req.params.id]);

        ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, performed_by)
            VALUES (?, ?, 'won', ?, ?, ?)`,
          [uuidv4(), req.params.id, 'Deal won', won_reason ? `Reason: ${won_reason}` : '', auth.getUserId(req)]);

        audit(auth.getUserId(req), 'deal_won', 'deal', req.params.id, {});
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/deals/:id/lost', authenticate, (req, res) => {
      try {
        const deal = q1(`SELECT * FROM deals WHERE id = ?`, [req.params.id]);
        if (!deal) return res.status(404).json({ error: 'Deal not found' });

        const { lost_reason } = req.body;
        if (!lost_reason) return res.status(400).json({ error: 'lost_reason is required' });

        const lostStage = q1(`SELECT id FROM pipeline_stages WHERE pipeline_id = ? AND stage_type = 'lost' LIMIT 1`, [deal.pipeline_id]);
        if (!lostStage) return res.status(400).json({ error: 'No lost stage in pipeline' });

        moveDealToStage(req.params.id, lostStage.id, auth.getUserId(req)).catch(() => {});

        ex(`UPDATE deals SET status = 'lost', lost_reason = ?, closed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
          [lost_reason, req.params.id]);

        ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, performed_by)
            VALUES (?, ?, 'lost', ?, ?, ?)`,
          [uuidv4(), req.params.id, 'Deal lost', `Reason: ${lost_reason}`, auth.getUserId(req)]);

        audit(auth.getUserId(req), 'deal_lost', 'deal', req.params.id, { reason: lost_reason });
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/deals/:id/assign', authenticate, (req, res) => {
      try {
        const { assigned_to } = req.body;
        if (!assigned_to) return res.status(400).json({ error: 'assigned_to is required' });

        const deal = q1(`SELECT * FROM deals WHERE id = ?`, [req.params.id]);
        if (!deal) return res.status(404).json({ error: 'Deal not found' });

        ex(`UPDATE deals SET assigned_to = ?, updated_at = datetime('now') WHERE id = ?`, [assigned_to, req.params.id]);

        ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, performed_by)
            VALUES (?, ?, 'assignment', ?, ?, ?)`,
          [uuidv4(), req.params.id, 'Deal reassigned', `Assigned to user ${assigned_to}`, auth.getUserId(req)]);

        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/deals/:id/activities', authenticate, (req, res) => {
      try {
        const activities = q(`SELECT * FROM deal_activities WHERE deal_id = ? ORDER BY created_at DESC`, [req.params.id]);
        res.json({
          success: true,
          activities: activities.map(a => ({ ...a, metadata: JSON.parse(a.metadata || '{}') }))
        });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/deals/kanban/:pipelineId', authenticate, (req, res) => {
      try {
        const stages = q(`SELECT * FROM pipeline_stages WHERE pipeline_id = ? ORDER BY stage_order ASC`, [req.params.pipelineId]);
        const stageIds = stages.map(s => s.id);

        let deals = [];
        if (stageIds.length) {
          const placeholders = stageIds.map(() => '?').join(',');
          deals = db.prepare(`SELECT * FROM deals WHERE stage_id IN (${placeholders}) ORDER BY position ASC`).all(...stageIds);
        }

        const kanban = stages.map(s => {
          s.auto_actions = JSON.parse(s.auto_actions || '[]');
          s.required_fields = JSON.parse(s.required_fields || '[]');
          s.deals = deals
            .filter(d => d.stage_id === s.id)
            .map(d => {
              d.tags = JSON.parse(d.tags || '[]');
              d.custom_fields = JSON.parse(d.custom_fields || '{}');
              return d;
            });
          return s;
        });

        res.json({ success: true, kanban });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/deals/reorder', authenticate, (req, res) => {
      try {
        const { items } = req.body;
        if (!Array.isArray(items)) return res.status(400).json({ error: 'items array required' });

        const t = db.prepare('BEGIN TRANSACTION');
        t.run();
        try {
          for (const item of items) {
            db.prepare('UPDATE deals SET position = ?, stage_id = ? WHERE id = ?').run(
              [item.position, item.stage_id, item.deal_id]
            );
          }
          t.run('COMMIT');
        } catch (e) {
          t.run('ROLLBACK');
          throw e;
        }
        res.json({ success: true, reordered: items.length });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Deal Activities
    // =====================================================================

    app.post('/api/crm/deals/:dealId/activities', authenticate, (req, res) => {
      try {
        const deal = q1(`SELECT * FROM deals WHERE id = ?`, [req.params.dealId]);
        if (!deal) return res.status(404).json({ error: 'Deal not found' });

        const { type, title, description, metadata, scheduled_at, to_stage_id } = req.body;
        if (!type) return res.status(400).json({ error: 'type is required' });

        const id = uuidv4();
        const fromStage = deal.stage_id;

        ex(`
          INSERT INTO deal_activities (id, deal_id, type, title, description, from_stage_id, to_stage_id, performed_by, metadata, scheduled_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, req.params.dealId, type, title || type, description || '', fromStage,
            to_stage_id || null, auth.getUserId(req), JSON.stringify(metadata || {}), scheduled_at || null]);

        if (to_stage_id) {
          moveDealToStage(req.params.dealId, to_stage_id, auth.getUserId(req));
        }

        if (['email', 'sms', 'whatsapp'].includes(type) && deal.customer_email) {
          if (type === 'email' && sendEmail) {
            sendEmail({ to: deal.customer_email, subject: title || 'Update', body: description || '' });
          } else if (type === 'whatsapp' && deal.customer_phone && sendWhatsApp) {
            sendWhatsApp({ to: deal.customer_phone, message: description || '' });
          }
        }

        const activity = q1(`SELECT * FROM deal_activities WHERE id = ?`, [id]);
        res.json({ success: true, activity: { ...activity, metadata: JSON.parse(activity.metadata || '{}') } });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/deals/activities/:id', authenticate, (req, res) => {
      try {
        const activity = q1(`SELECT * FROM deal_activities WHERE id = ?`, [req.params.id]);
        if (!activity) return res.status(404).json({ error: 'Activity not found' });
        ex('DELETE FROM deal_activities WHERE id = ?', [req.params.id]);
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Tasks
    // =====================================================================

    app.get('/api/crm/tasks', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const userId = auth.getUserId(req);
        let sql = `SELECT * FROM tasks WHERE page_id = ?`;
        const params = [pageId];
        const filters = [];

        if (req.query.status) { filters.push('status = ?'); params.push(req.query.status); }
        if (req.query.assigned_to) { filters.push('assigned_to = ?'); params.push(req.query.assigned_to); }
        else { filters.push('(assigned_to = ? OR assigned_by = ?)'); params.push(userId, userId); }
        if (req.query.team_id) { filters.push('team_id = ?'); params.push(req.query.team_id); }
        if (req.query.due_date) { filters.push('due_date = ?'); params.push(req.query.due_date); }
        if (req.query.related_entity_type && req.query.related_entity_id) {
          filters.push('related_entity_type = ? AND related_entity_id = ?');
          params.push(req.query.related_entity_type, req.query.related_entity_id);
        }
        if (req.query.search) {
          filters.push('(title LIKE ? OR description LIKE ?)');
          params.push(`%${req.query.search}%`, `%${req.query.search}%`);
        }

        sql += filters.length ? ' AND ' + filters.join(' AND ') : '';
        sql += ` ORDER BY CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 END, due_date ASC`;

        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const countSql = sql.replace('ORDER BY', 'AND 1=1 ORDER BY').split('ORDER BY')[0];
        const total = db.prepare(`SELECT COUNT(*) as cnt FROM (${countSql})`).get(...params).cnt;

        res.json({
          success: true,
          tasks: db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset),
          pagination: { page, limit, total, total_pages: Math.ceil(total / limit) }
        });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/tasks', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { title, description, type, related_entity_type, related_entity_id,
                assigned_to, team_id, priority, due_date, due_time, tags } = req.body;

        if (!title) return res.status(400).json({ error: 'title is required' });

        const id = uuidv4();
        const userId = auth.getUserId(req);
        ex(`
          INSERT INTO tasks (id, page_id, title, description, type, related_entity_type, related_entity_id,
            assigned_to, assigned_by, team_id, priority, due_date, due_time, tags)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, title, description || '', type || 'general',
            related_entity_type || null, related_entity_id || null,
            assigned_to || null, userId, team_id || null, priority || 'normal',
            due_date || null, due_time || null, JSON.stringify(tags || [])]);

        const task = q1(`SELECT * FROM tasks WHERE id = ?`, [id]);
        if (assigned_to && assigned_to !== userId) {
          ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, performed_by)
              VALUES (?, ?, 'task_assignment', ?, ?, ?)`,
            [uuidv4(), related_entity_id || '', 'Task assigned', title, userId]);
        }

        audit(userId, 'task_created', 'task', id, { title });
        res.json({ success: true, task });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/tasks/:id', authenticate, (req, res) => {
      const task = q1(`SELECT * FROM tasks WHERE id = ?`, [req.params.id]);
      if (!task) return res.status(404).json({ error: 'Task not found' });
      res.json({ success: true, task });
    });

    app.put('/api/crm/tasks/:id', authenticate, (req, res) => {
      try {
        const task = q1(`SELECT * FROM tasks WHERE id = ?`, [req.params.id]);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const fields = ['title','description','type','related_entity_type','related_entity_id',
          'assigned_to','team_id','priority','status','due_date','due_time','reminder_at'];
        const sets = [], vals = [];
        for (const f of fields) {
          if (req.body[f] !== undefined) { sets.push(`${f} = ?`); vals.push(req.body[f]); }
        }
        if (req.body.tags !== undefined) { sets.push('tags = ?'); vals.push(JSON.stringify(req.body.tags)); }
        if (!sets.length) return res.json({ success: true, task });

        sets.push('updated_at = datetime(\'now\')');
        vals.push(req.params.id);
        db.prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        audit(auth.getUserId(req), 'task_updated', 'task', req.params.id, req.body);
        res.json({ success: true, task: q1(`SELECT * FROM tasks WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/tasks/:id', authenticate, (req, res) => {
      ex('DELETE FROM tasks WHERE id = ?', [req.params.id]);
      audit(auth.getUserId(req), 'task_deleted', 'task', req.params.id, {});
      res.json({ success: true });
    });

    app.post('/api/crm/tasks/:id/complete', authenticate, (req, res) => {
      try {
        const task = q1(`SELECT * FROM tasks WHERE id = ?`, [req.params.id]);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        ex(`UPDATE tasks SET status = 'completed', completed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
          [req.params.id]);

        if (task.related_entity_type && task.related_entity_id) {
          ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, performed_by)
              VALUES (?, ?, 'task_completed', ?, ?, ?)`,
            [uuidv4(), task.related_entity_id, 'Task completed', task.title, auth.getUserId(req)]);
        }

        res.json({ success: true, task: q1(`SELECT * FROM tasks WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/tasks/today', authenticate, (req, res) => {
      const userId = auth.getUserId(req);
      const today = new Date().toISOString().split('T')[0];
      const tasks = q(
        `SELECT * FROM tasks WHERE assigned_to = ? AND due_date = ? AND status != 'completed' ORDER BY priority DESC`,
        [userId, today]
      );
      res.json({ success: true, tasks });
    });

    app.get('/api/crm/tasks/overdue', authenticate, (req, res) => {
      const userId = auth.getUserId(req);
      const today = new Date().toISOString().split('T')[0];
      const tasks = q(
        `SELECT * FROM tasks WHERE assigned_to = ? AND due_date < ? AND status NOT IN ('completed', 'cancelled') ORDER BY due_date ASC`,
        [userId, today]
      );
      res.json({ success: true, tasks });
    });

    app.post('/api/crm/tasks/:id/reminder', authenticate, (req, res) => {
      try {
        const task = q1(`SELECT * FROM tasks WHERE id = ?`, [req.params.id]);
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const { remind_at } = req.body;
        ex(`UPDATE tasks SET reminder_at = ? WHERE id = ?`, [remind_at, req.params.id]);
        res.json({ success: true, reminder_at: remind_at });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Segments
    // =====================================================================

    app.get('/api/crm/segments', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        let segments = q(`SELECT * FROM segments WHERE page_id = ? ORDER BY name ASC`, [pageId]);

        if (req.query.with_count === 'true') {
          for (const s of segments) {
            try {
              const rules = JSON.parse(s.filter_rules || '[]');
              const sql = parseSegmentRules(rules, 'c');
              if (sql) {
                const row = db.prepare(`SELECT COUNT(*) as cnt FROM customers c ${sql}`).get();
                s.cached_count = row.cnt;
              }
            } catch (e) { s.cached_count = 0; }
          }
        }

        segments = segments.map(s => ({
          ...s,
          filter_rules: JSON.parse(s.filter_rules || '[]'),
          is_dynamic: !!s.is_dynamic
        }));

        res.json({ success: true, segments });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/segments', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { name, entity_type, description, filter_rules, match_type, is_dynamic } = req.body;
        if (!name) return res.status(400).json({ error: 'name is required' });

        const id = uuidv4();
        ex(`
          INSERT INTO segments (id, page_id, name, entity_type, description, filter_rules, match_type, is_dynamic, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, name, entity_type || 'customer', description || '',
            JSON.stringify(filter_rules || []), match_type || 'all', is_dynamic ? 1 : 1, auth.getUserId(req)]);

        audit(auth.getUserId(req), 'segment_created', 'segment', id, { name });
        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/segments/:id', authenticate, (req, res) => {
      const segment = q1(`SELECT * FROM segments WHERE id = ?`, [req.params.id]);
      if (!segment) return res.status(404).json({ error: 'Segment not found' });
      segment.filter_rules = JSON.parse(segment.filter_rules || '[]');
      segment.is_dynamic = !!segment.is_dynamic;
      res.json({ success: true, segment });
    });

    app.put('/api/crm/segments/:id', authenticate, (req, res) => {
      try {
        const segment = q1(`SELECT * FROM segments WHERE id = ?`, [req.params.id]);
        if (!segment) return res.status(404).json({ error: 'Segment not found' });

        const { name, description, filter_rules, match_type, is_dynamic } = req.body;
        const sets = [], vals = [];
        if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (filter_rules !== undefined) { sets.push('filter_rules = ?'); vals.push(JSON.stringify(filter_rules)); }
        if (match_type !== undefined) { sets.push('match_type = ?'); vals.push(match_type); }
        if (is_dynamic !== undefined) { sets.push('is_dynamic = ?'); vals.push(is_dynamic ? 1 : 0); }

        if (!sets.length) return res.json({ success: true, segment });
        vals.push(req.params.id);
        db.prepare(`UPDATE segments SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        audit(auth.getUserId(req), 'segment_updated', 'segment', req.params.id, req.body);
        res.json({ success: true, segment: q1(`SELECT * FROM segments WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/segments/:id', authenticate, (req, res) => {
      ex('DELETE FROM segment_members WHERE segment_id = ?', [req.params.id]);
      ex('DELETE FROM segments WHERE id = ?', [req.params.id]);
      audit(auth.getUserId(req), 'segment_deleted', 'segment', req.params.id, {});
      res.json({ success: true });
    });

    app.post('/api/crm/segments/:id/calculate', authenticate, (req, res) => {
      try {
        const segment = q1(`SELECT * FROM segments WHERE id = ?`, [req.params.id]);
        if (!segment) return res.status(404).json({ error: 'Segment not found' });

        const rules = JSON.parse(segment.filter_rules || '[]');
        let sql = parseSegmentRules(rules, 'c');
        if (!sql) sql = '1=1';

        let customerIds;
        if (sql === '1=1') {
          customerIds = q(`SELECT id FROM customers WHERE page_id = ?`, [segment.page_id]).map(r => r.id);
        } else {
          customerIds = db.prepare(`SELECT id FROM customers c ${sql}`).all().map(r => r.id);
        }

        if (!segment.is_dynamic) {
          ex('DELETE FROM segment_members WHERE segment_id = ?', [req.params.id]);
          for (const cid of customerIds) {
            ex(`INSERT OR IGNORE INTO segment_members (id, segment_id, entity_id) VALUES (?, ?, ?)`,
              [uuidv4(), req.params.id, cid]);
          }
        }

        ex(`UPDATE segments SET cached_count = ?, last_calculated_at = datetime('now') WHERE id = ?`,
          [customerIds.length, req.params.id]);

        audit(auth.getUserId(req), 'segment_calculated', 'segment', req.params.id, { count: customerIds.length });
        res.json({ success: true, count: customerIds.length, member_ids: customerIds });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/segments/:id/members', authenticate, (req, res) => {
      try {
        const segment = q1(`SELECT * FROM segments WHERE id = ?`, [req.params.id]);
        if (!segment) return res.status(404).json({ error: 'Segment not found' });

        let members;
        if (segment.is_dynamic) {
          const rules = JSON.parse(segment.filter_rules || '[]');
          const sql = parseSegmentRules(rules, 'c');
          members = sql ? db.prepare(`SELECT c.* FROM customers c ${sql}`).all() :
            q(`SELECT * FROM customers WHERE page_id = ?`, [segment.page_id]);
        } else {
          members = db.prepare(`
            SELECT c.* FROM customers c
            INNER JOIN segment_members sm ON sm.entity_id = c.id
            WHERE sm.segment_id = ?
          `).all(req.params.id);
        }

        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const start = (page - 1) * limit;
        const paginated = members.slice(start, start + limit);

        res.json({
          success: true,
          members: paginated,
          pagination: { page, limit, total: members.length, total_pages: Math.ceil(members.length / limit) }
        });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/segments/:id/members', authenticate, (req, res) => {
      try {
        const { entity_id } = req.body;
        if (!entity_id) return res.status(400).json({ error: 'entity_id is required' });

        ex(`INSERT OR IGNORE INTO segment_members (id, segment_id, entity_id) VALUES (?, ?, ?)`,
          [uuidv4(), req.params.id, entity_id]);

        ex(`UPDATE segments SET cached_count = cached_count + 1 WHERE id = ?`, [req.params.id]);
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/segments/:id/members/:entityId', authenticate, (req, res) => {
      try {
        ex(`DELETE FROM segment_members WHERE segment_id = ? AND entity_id = ?`, [req.params.id, req.params.entityId]);
        ex(`UPDATE segments SET cached_count = MAX(0, cached_count - 1) WHERE id = ?`, [req.params.id]);
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Tags
    // =====================================================================

    app.get('/api/crm/tags', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const entityType = req.query.entity_type;
        let sql = `SELECT * FROM tags WHERE page_id = ?`;
        const params = [pageId];
        if (entityType) { sql += ` AND (entity_type = ? OR entity_type = 'all')`; params.push(entityType); }
        sql += ' ORDER BY name ASC';

        const tags = db.prepare(sql).all(...params).map(t => ({
          ...t,
          auto_apply_rules: JSON.parse(t.auto_apply_rules || '{}')
        }));
        res.json({ success: true, tags });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/tags', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { name, color, entity_type, description, auto_apply_rules } = req.body;
        if (!name) return res.status(400).json({ error: 'name is required' });

        const id = uuidv4();
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

        ex(`
          INSERT INTO tags (id, page_id, name, slug, color, entity_type, description, auto_apply_rules)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, name, slug, color || '#6B7280', entity_type || 'all', description || '',
            JSON.stringify(auto_apply_rules || {})]);

        audit(auth.getUserId(req), 'tag_created', 'tag', id, { name });
        res.json({ success: true, id, slug });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/tags/:id', authenticate, (req, res) => {
      try {
        const tag = q1(`SELECT * FROM tags WHERE id = ?`, [req.params.id]);
        if (!tag) return res.status(404).json({ error: 'Tag not found' });

        const { name, color, description, auto_apply_rules } = req.body;
        const sets = [], vals = [];
        if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
        if (color !== undefined) { sets.push('color = ?'); vals.push(color); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (auto_apply_rules !== undefined) { sets.push('auto_apply_rules = ?'); vals.push(JSON.stringify(auto_apply_rules)); }
        if (!sets.length) return res.json({ success: true, tag });

        vals.push(req.params.id);
        db.prepare(`UPDATE tags SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        res.json({ success: true, tag: q1(`SELECT * FROM tags WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/tags/:id', authenticate, (req, res) => {
      ex('DELETE FROM tag_assignments WHERE tag_id = ?', [req.params.id]);
      ex('DELETE FROM tags WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    });

    app.post('/api/crm/tags/assign', authenticate, (req, res) => {
      try {
        const { entity_type, entity_id, tag_id } = req.body;
        if (!entity_type || !entity_id || !tag_id) return res.status(400).json({ error: 'entity_type, entity_id, and tag_id are required' });

        ex(`INSERT OR IGNORE INTO tag_assignments (id, tag_id, entity_type, entity_id, assigned_by)
            VALUES (?, ?, ?, ?, ?)`, [uuidv4(), tag_id, entity_type, entity_id, auth.getUserId(req)]);
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/tags/assign', authenticate, (req, res) => {
      try {
        const { entity_type, entity_id, tag_id } = req.query;
        if (!entity_type || !entity_id || !tag_id) return res.status(400).json({ error: 'entity_type, entity_id, and tag_id are required' });

        ex('DELETE FROM tag_assignments WHERE tag_id = ? AND entity_type = ? AND entity_id = ?',
          [tag_id, entity_type, entity_id]);
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/tags/by-entity/:entityType/:entityId', authenticate, (req, res) => {
      try {
        const tags = q(`
          SELECT t.* FROM tags t
          INNER JOIN tag_assignments ta ON ta.tag_id = t.id
          WHERE ta.entity_type = ? AND ta.entity_id = ?
          ORDER BY t.name ASC
        `, [req.params.entityType, req.params.entityId]);
        res.json({ success: true, tags });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Custom Entities
    // =====================================================================

    app.get('/api/crm/entities', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const entities = q(`SELECT * FROM custom_entities WHERE page_id = ? AND active = 1 ORDER BY name ASC`, [pageId]);
        res.json({
          success: true,
          entities: entities.map(e => ({
            ...e,
            fields: JSON.parse(e.fields || '[]'),
            views: JSON.parse(e.views || '{}'),
            permissions: JSON.parse(e.permissions || '{}'),
            settings: JSON.parse(e.settings || '{}'),
          }))
        });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/entities', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { name, slug, plural_name, icon, description, fields, views, permissions, settings } = req.body;
        if (!name || !slug) return res.status(400).json({ error: 'name and slug are required' });

        const id = uuidv4();
        ex(`
          INSERT INTO custom_entities (id, page_id, name, slug, plural_name, icon, description, fields, views, permissions, settings)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, name, slug, plural_name || `${name}s`, icon || '📦', description || '',
            JSON.stringify(fields || []), JSON.stringify(views || {}), JSON.stringify(permissions || {}),
            JSON.stringify(settings || {})]);

        audit(auth.getUserId(req), 'custom_entity_created', 'custom_entity', id, { name, slug });
        res.json({ success: true, id });
      } catch (e) {
        if (e.message.includes('UNIQUE constraint')) return res.status(409).json({ error: 'Slug already exists' });
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/entities/:id', authenticate, (req, res) => {
      const entity = q1(`SELECT * FROM custom_entities WHERE id = ?`, [req.params.id]);
      if (!entity) return res.status(404).json({ error: 'Entity not found' });

      entity.fields = JSON.parse(entity.fields || '[]');
      entity.views = JSON.parse(entity.views || '{}');
      entity.permissions = JSON.parse(entity.permissions || '{}');
      entity.settings = JSON.parse(entity.settings || '{}');
      res.json({ success: true, entity });
    });

    app.put('/api/crm/entities/:id', authenticate, (req, res) => {
      try {
        const entity = q1(`SELECT * FROM custom_entities WHERE id = ?`, [req.params.id]);
        if (!entity) return res.status(404).json({ error: 'Entity not found' });

        const { name, plural_name, icon, description, fields, views, permissions, settings, active } = req.body;
        const sets = [], vals = [];
        if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
        if (plural_name !== undefined) { sets.push('plural_name = ?'); vals.push(plural_name); }
        if (icon !== undefined) { sets.push('icon = ?'); vals.push(icon); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (fields !== undefined) { sets.push('fields = ?'); vals.push(JSON.stringify(fields)); }
        if (views !== undefined) { sets.push('views = ?'); vals.push(JSON.stringify(views)); }
        if (permissions !== undefined) { sets.push('permissions = ?'); vals.push(JSON.stringify(permissions)); }
        if (settings !== undefined) { sets.push('settings = ?'); vals.push(JSON.stringify(settings)); }
        if (active !== undefined) { sets.push('active = ?'); vals.push(active ? 1 : 0); }

        if (!sets.length) return res.json({ success: true, entity });
        vals.push(req.params.id);
        db.prepare(`UPDATE custom_entities SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        res.json({ success: true, entity: q1(`SELECT * FROM custom_entities WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/entities/:id', authenticate, (req, res) => {
      ex('DELETE FROM custom_entity_records WHERE entity_id = ?', [req.params.id]);
      ex('DELETE FROM custom_entities WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    });

    app.post('/api/crm/entities/:id/records', authenticate, (req, res) => {
      try {
        const entity = q1(`SELECT * FROM custom_entities WHERE id = ?`, [req.params.id]);
        if (!entity) return res.status(404).json({ error: 'Entity not found' });

        const { data, tags } = req.body;
        const id = uuidv4();
        ex(`
          INSERT INTO custom_entity_records (id, entity_id, page_id, data, tags, created_by)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [id, req.params.id, entity.page_id, JSON.stringify(data || {}), JSON.stringify(tags || []), auth.getUserId(req)]);

        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/entities/:id/records', authenticate, (req, res) => {
      try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;

        const total = db.prepare(`SELECT COUNT(*) as cnt FROM custom_entity_records WHERE entity_id = ?`).get(req.params.id).cnt;
        let records = db.prepare(`SELECT * FROM custom_entity_records WHERE entity_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`)
          .all(req.params.id, limit, offset);

        records = records.map(r => {
          r.data = JSON.parse(r.data || '{}');
          r.tags = JSON.parse(r.tags || '[]');
          return r;
        });

        res.json({ success: true, records, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/entities/:id/records/:recordId', authenticate, (req, res) => {
      const record = q1(`SELECT * FROM custom_entity_records WHERE id = ? AND entity_id = ?`, [req.params.recordId, req.params.id]);
      if (!record) return res.status(404).json({ error: 'Record not found' });
      record.data = JSON.parse(record.data || '{}');
      record.tags = JSON.parse(record.tags || '[]');
      res.json({ success: true, record });
    });

    app.put('/api/crm/entities/:id/records/:recordId', authenticate, (req, res) => {
      try {
        const record = q1(`SELECT * FROM custom_entity_records WHERE id = ? AND entity_id = ?`, [req.params.recordId, req.params.id]);
        if (!record) return res.status(404).json({ error: 'Record not found' });

        const { data, tags } = req.body;
        const sets = ['updated_at = datetime(\'now\')'], vals = [];
        if (data !== undefined) { sets.push('data = ?'); vals.push(JSON.stringify(data)); }
        if (tags !== undefined) { sets.push('tags = ?'); vals.push(JSON.stringify(tags)); }

        vals.push(req.params.recordId);
        db.prepare(`UPDATE custom_entity_records SET ${sets.join(', ')} WHERE id = ?`).run(vals);
        res.json({ success: true, record: q1(`SELECT * FROM custom_entity_records WHERE id = ?`, [req.params.recordId]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/entities/:id/records/:recordId', authenticate, (req, res) => {
      ex('DELETE FROM custom_entity_records WHERE id = ? AND entity_id = ?', [req.params.recordId, req.params.id]);
      res.json({ success: true });
    });

    // =====================================================================
    // ROUTES — Lead Scoring
    // =====================================================================

    app.get('/api/crm/scoring-rules', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        let rules = q(`SELECT * FROM lead_scoring_rules WHERE page_id = ?`, [pageId]);
        if (req.query.enabled !== undefined) {
          rules = rules.filter(r => r.enabled == (req.query.enabled === 'true' ? 1 : 0));
        }
        res.json({
          success: true,
          rules: rules.map(r => ({
            ...r,
            rules: JSON.parse(r.rules || '[]'),
            actions: JSON.parse(r.actions || '[]'),
            enabled: !!r.enabled
          }))
        });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/scoring-rules', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { name, description, rules, actions, priority } = req.body;
        if (!name) return res.status(400).json({ error: 'name is required' });

        const id = uuidv4();
        ex(`
          INSERT INTO lead_scoring_rules (id, page_id, name, description, rules, actions, priority, enabled)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        `, [id, pageId, name, description || '', JSON.stringify(rules || []), JSON.stringify(actions || []), priority || 0]);

        audit(auth.getUserId(req), 'scoring_rule_created', 'lead_scoring_rule', id, { name });
        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/scoring-rules/:id', authenticate, (req, res) => {
      try {
        const rule = q1(`SELECT * FROM lead_scoring_rules WHERE id = ?`, [req.params.id]);
        if (!rule) return res.status(404).json({ error: 'Rule not found' });

        const { name, description, rules, actions, enabled, priority } = req.body;
        const sets = [], vals = [];
        if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (rules !== undefined) { sets.push('rules = ?'); vals.push(JSON.stringify(rules)); }
        if (actions !== undefined) { sets.push('actions = ?'); vals.push(JSON.stringify(actions)); }
        if (enabled !== undefined) { sets.push('enabled = ?'); vals.push(enabled ? 1 : 0); }
        if (priority !== undefined) { sets.push('priority = ?'); vals.push(priority); }
        if (!sets.length) return res.json({ success: true, rule });

        vals.push(req.params.id);
        db.prepare(`UPDATE lead_scoring_rules SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        res.json({ success: true, rule: q1(`SELECT * FROM lead_scoring_rules WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/scoring-rules/:id', authenticate, (req, res) => {
      ex('DELETE FROM lead_scoring_rules WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    });

    app.post('/api/crm/scoring-rules/:id/apply', authenticate, async (req, res) => {
      try {
        const rule = q1(`SELECT * FROM lead_scoring_rules WHERE id = ?`, [req.params.id]);
        if (!rule) return res.status(404).json({ error: 'Rule not found' });

        const customers = q(`SELECT id FROM customers WHERE page_id = ?`, [rule.page_id]);
        for (const c of customers) {
          await calculateLeadScore(c.id, rule.page_id);
        }

        audit(auth.getUserId(req), 'scoring_rule_applied', 'lead_scoring_rule', req.params.id, {});
        res.json({ success: true, applied_to: customers.length });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/scoring-rules/recalculate-all', authenticate, async (req, res) => {
      try {
        const pageId = getPageId(req);
        const customers = q(`SELECT id FROM customers WHERE page_id = ?`, [pageId]);
        let updated = 0;
        for (const c of customers) {
          const result = await calculateLeadScore(c.id, pageId);
          if (result) updated++;
        }

        audit(auth.getUserId(req), 'scores_recalculated', 'lead_score', null, { customers: updated });
        res.json({ success: true, updated });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/scoring-rules/customers/:customerId', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const score = q1(`SELECT * FROM lead_scores WHERE customer_id = ? AND page_id = ?`, [req.params.customerId, pageId || '']);
        if (!score) return res.status(404).json({ error: 'No score found for this customer' });
        score.factors = JSON.parse(score.factors || '{}');
        res.json({ success: true, score });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.get('/api/crm/scoring-rules/top-scored', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);

        const top = q(`
          SELECT ls.*, c.name as customer_name, c.email as customer_email, c.company as customer_company
          FROM lead_scores ls
          LEFT JOIN customers c ON c.id = ls.customer_id
          WHERE ls.page_id = ?
          ORDER BY ls.score DESC
          LIMIT ?
        `, [pageId || '', limit]);

        res.json({ success: true, top: top.map(s => ({ ...s, factors: JSON.parse(s.factors || '{}') })) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Saved Filters
    // =====================================================================

    app.get('/api/crm/saved-filters', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const userId = auth.getUserId(req);
        let filters = q(
          `SELECT * FROM saved_filters WHERE page_id = ? AND (user_id = ? OR is_shared = 1) ORDER BY created_at DESC`,
          [pageId, userId]
        );
        filters = filters.map(f => ({ ...f, filter_data: JSON.parse(f.filter_data || '{}') }));
        res.json({ success: true, filters });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/saved-filters', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { name, entity_type, filter_data, is_shared, is_default } = req.body;
        if (!name || !entity_type) return res.status(400).json({ error: 'name and entity_type are required' });

        const id = uuidv4();
        ex(`
          INSERT INTO saved_filters (id, page_id, user_id, name, entity_type, filter_data, is_shared, is_default)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, auth.getUserId(req), name, entity_type, JSON.stringify(filter_data || {}), is_shared ? 1 : 0, is_default ? 1 : 0]);

        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/saved-filters/:id', authenticate, (req, res) => {
      ex('DELETE FROM saved_filters WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    });

    // =====================================================================
    // ROUTES — Notes
    // =====================================================================

    app.get('/api/crm/notes/:entityType/:entityId', authenticate, (req, res) => {
      try {
        const notes = q(
          `SELECT * FROM notes WHERE related_entity_type = ? AND related_entity_id = ?
           ORDER BY is_pinned DESC, created_at DESC`,
          [req.params.entityType, req.params.entityId]
        );
        res.json({ success: true, notes });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/notes', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { related_entity_type, related_entity_id, title, content } = req.body;
        if (!related_entity_type || !related_entity_id || !content)
          return res.status(400).json({ error: 'related_entity_type, related_entity_id, and content are required' });

        const id = uuidv4();
        ex(`
          INSERT INTO notes (id, page_id, related_entity_type, related_entity_id, title, content, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, related_entity_type, related_entity_id, title || null, content, auth.getUserId(req)]);

        if (related_entity_type === 'deal') {
          ex(`INSERT INTO deal_activities (id, deal_id, type, title, description, performed_by)
              VALUES (?, ?, 'note', ?, ?, ?)`,
            [uuidv4(), related_entity_id, 'Note added', title || 'Note', auth.getUserId(req)]);
        }

        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/notes/:id', authenticate, (req, res) => {
      try {
        const note = q1(`SELECT * FROM notes WHERE id = ?`, [req.params.id]);
        if (!note) return res.status(404).json({ error: 'Note not found' });

        const { title, content } = req.body;
        const sets = [], vals = [];
        if (title !== undefined) { sets.push('title = ?'); vals.push(title); }
        if (content !== undefined) { sets.push('content = ?'); vals.push(content); }
        if (!sets.length) return res.json({ success: true, note });

        sets.push('updated_at = datetime(\'now\')');
        vals.push(req.params.id);
        db.prepare(`UPDATE notes SET ${sets.join(', ')} WHERE id = ?`).run(vals);

        res.json({ success: true, note: q1(`SELECT * FROM notes WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/notes/:id', authenticate, (req, res) => {
      ex('DELETE FROM notes WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    });

    app.post('/api/crm/notes/:id/pin', authenticate, (req, res) => {
      try {
        const note = q1(`SELECT is_pinned FROM notes WHERE id = ?`, [req.params.id]);
        if (!note) return res.status(404).json({ error: 'Note not found' });

        const newState = note.is_pinned ? 0 : 1;
        ex('UPDATE notes SET is_pinned = ? WHERE id = ?', [newState, req.params.id]);
        res.json({ success: true, is_pinned: !!newState });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    // =====================================================================
    // ROUTES — Reminders
    // =====================================================================

    app.get('/api/crm/reminders', authenticate, (req, res) => {
      try {
        const userId = auth.getUserId(req);
        const pageId = getPageId(req);
        let sql = `SELECT * FROM reminders WHERE page_id = ? AND assigned_to = ?`;
        const params = [pageId, userId];

        if (req.query.completed !== undefined) {
          sql += ' AND completed = ?';
          params.push(req.query.completed === 'true' ? 1 : 0);
        }
        if (req.query.type) { sql += ' AND type = ?'; params.push(req.query.type); }

        sql += ' ORDER BY remind_at ASC';
        const reminders = db.prepare(sql).all(...params);
        res.json({ success: true, reminders });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.post('/api/crm/reminders', authenticate, (req, res) => {
      try {
        const pageId = getPageId(req);
        const { related_entity_type, related_entity_id, type, title, description, remind_at, assigned_to } = req.body;
        if (!title || !remind_at) return res.status(400).json({ error: 'title and remind_at are required' });

        const id = uuidv4();
        ex(`
          INSERT INTO reminders (id, page_id, related_entity_type, related_entity_id, type, title, description, remind_at, assigned_to)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, pageId, related_entity_type || null, related_entity_id || null, type || 'follow_up',
            title, description || '', remind_at, assigned_to || auth.getUserId(req)]);

        res.json({ success: true, id });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.put('/api/crm/reminders/:id', authenticate, (req, res) => {
      try {
        const reminder = q1(`SELECT * FROM reminders WHERE id = ?`, [req.params.id]);
        if (!reminder) return res.status(404).json({ error: 'Reminder not found' });

        const { title, description, remind_at, completed } = req.body;
        const sets = [], vals = [];
        if (title !== undefined) { sets.push('title = ?'); vals.push(title); }
        if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
        if (remind_at !== undefined) { sets.push('remind_at = ?'); vals.push(remind_at); }
        if (completed !== undefined) { sets.push('completed = ?'); vals.push(completed ? 1 : 0); }
        if (!sets.length) return res.json({ success: true, reminder });

        vals.push(req.params.id);
        db.prepare(`UPDATE reminders SET ${sets.join(', ')} WHERE id = ?`).run(vals);
        res.json({ success: true, reminder: q1(`SELECT * FROM reminders WHERE id = ?`, [req.params.id]) });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    app.delete('/api/crm/reminders/:id', authenticate, (req, res) => {
      ex('DELETE FROM reminders WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    });

    app.post('/api/crm/reminders/:id/dismiss', authenticate, (req, res) => {
      try {
        ex('UPDATE reminders SET completed = 1, notified = 1 WHERE id = ?', [req.params.id]);
        res.json({ success: true });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });

    console.log('[crm-customization] Routes initialized successfully');

    // ──────────────────────────────────────────────────────────────────────
    // PHARMA INTEGRATION: Patient-Enhanced CRM
    // ──────────────────────────────────────────────────────────────────────

    // POST /api/crm/pharma/patient-profile — Create/update patient profile with medical fields
    registerRoute('post', '/api/crm/pharma/patient-profile', requireAuth, (req, res) => {
      // Body: customer_id, date_of_birth, gender, weight_kg, height_cm, blood_type,
      //       allergies[], conditions[], current_medications[], insurance_provider, policy_number
      // Creates/updates customer with pharma-specific fields stored in custom_fields JSON
    });

    // GET /api/crm/pharma/patient-profile/:customerId
    registerRoute('get', '/api/crm/pharma/patient-profile/:customerId', requireAuth, (req, res) => {
      // Returns full patient profile with medical history and active prescriptions
    });

    // POST /api/crm/pharma/refill-reminder — Schedule refill reminders
    registerRoute('post', '/api/crm/pharma/refill-reminder', requireAuth, (req, res) => {
      // Body: customer_id, prescription_id, days_before (default 7), channel (email/whatsapp/sms)
      // Creates medication_adherence entries with reminder flags
    });

    // GET /api/crm/pharma/patients/due — Patients due for refill or followup
    registerRoute('get', '/api/crm/pharma/patients/due', requireAuth, (req, res) => {
      // Returns patients with upcoming refill dates, overdue doses, or scheduled MTM
    });
    // =====================================================================
    // INDUSTRY INTEGRATION — Multi-Industry CRM tables, routes, helpers
    // =====================================================================

    // Industry CRM configuration table
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_config (
      id TEXT PRIMARY KEY,
      industry_key TEXT NOT NULL UNIQUE,
      customer_label TEXT DEFAULT 'customer',
      pipeline_stages TEXT DEFAULT '[]',
      default_tags TEXT DEFAULT '[]',
      custom_fields TEXT DEFAULT '{}',
      auto_rules TEXT DEFAULT '[]',
      compliance_fields TEXT DEFAULT '[]',
      communication_templates TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    // Healthcare / Medical
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_medical (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      date_of_birth TEXT, gender TEXT DEFAULT '', blood_type TEXT DEFAULT '',
      height_cm REAL, weight_kg REAL, allergies TEXT DEFAULT '[]',
      conditions TEXT DEFAULT '[]', current_medications TEXT DEFAULT '[]',
      insurance_provider TEXT DEFAULT '', insurance_policy TEXT DEFAULT '',
      last_visit_date TEXT, next_appointment_date TEXT, vip_status INTEGER DEFAULT 0,
      notes TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now'))
    )`);

    // Real Estate
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_realestate (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      lead_source TEXT DEFAULT '', budget_min REAL DEFAULT 0, budget_max REAL DEFAULT 0,
      property_type TEXT DEFAULT '', preferred_location TEXT DEFAULT '',
      bedrooms TEXT DEFAULT '', possession_preference TEXT DEFAULT '',
      home_loan_required INTEGER DEFAULT 0, bank_preference TEXT DEFAULT '',
      visit_date TEXT, project_interest TEXT DEFAULT '', rera_number TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    // Hospitality
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_hospitality (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      guest_type TEXT DEFAULT 'individual', membership_tier TEXT DEFAULT '',
      stay_history TEXT DEFAULT '[]', preferences TEXT DEFAULT '{}',
      special_occasions TEXT DEFAULT '[]', loyalty_points INTEGER DEFAULT 0,
      vip_status INTEGER DEFAULT 0, dietary_requirements TEXT DEFAULT '[]',
      room_preferences TEXT DEFAULT '{}', travel_preferences TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    // NGO / Donations
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_donations (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      donation_type TEXT DEFAULT 'one_time', total_donated REAL DEFAULT 0,
      first_donation_date TEXT, last_donation_date TEXT,
      donation_campaigns TEXT DEFAULT '[]', tax_benefit_claimed INTEGER DEFAULT 0,
      preferred_causes TEXT DEFAULT '[]', volunteer_interested INTEGER DEFAULT 0,
      csr_partner INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now'))
    )`);

    // Automotive
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_automotive (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      vehicle_owned TEXT DEFAULT '[]', service_history TEXT DEFAULT '[]',
      last_service_date TEXT, next_service_due TEXT, warranty_expiry TEXT,
      preferred_service_center TEXT DEFAULT '', vehicle_interest TEXT DEFAULT '',
      financing_preference TEXT DEFAULT '', test_drive_done INTEGER DEFAULT 0,
      insurance_expiry TEXT, created_at TEXT DEFAULT (datetime('now'))
    )`);

    // Education / EdTech
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_education (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      student_id TEXT, enrollment_date TEXT, course_name TEXT DEFAULT '',
      qualification TEXT DEFAULT '', experience_years REAL DEFAULT 0,
      placement_status TEXT DEFAULT 'active', parent_name TEXT DEFAULT '',
      parent_phone TEXT DEFAULT '', scholarship_eligible INTEGER DEFAULT 0,
      attendance_pct REAL DEFAULT 0, grade_score REAL DEFAULT 0,
      batch_id TEXT, mentor_id TEXT, created_at TEXT DEFAULT (datetime('now'))
    )`);

    // Insurance
    db.exec(`CREATE TABLE IF NOT EXISTS industry_crm_insurance (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      policy_number TEXT, policy_type TEXT DEFAULT '', sum_insured REAL DEFAULT 0,
      premium_amount REAL DEFAULT 0, premium_frequency TEXT DEFAULT 'yearly',
      policy_start_date TEXT, policy_end_date TEXT, nominee_name TEXT DEFAULT '',
      nominee_relation TEXT DEFAULT '', claims_filed INTEGER DEFAULT 0,
      last_claim_date TEXT, renewal_due_date TEXT, created_at TEXT DEFAULT (datetime('now'))
    )`);

    // ------------------------------------------------------------------
    // INDUSTRY CRM — API ROUTES
    // ------------------------------------------------------------------

    // Config routes
    registerRoute('get', '/api/crm/industries/:key/config', requireAuth, (req, res) => {
      const row = db.prepare('SELECT * FROM industry_crm_config WHERE industry_key = ?').get(req.params.key);
      res.json(row || { industry_key: req.params.key, ...getDefaultIndustryCRMConfig(req.params.key) });
    });

    registerRoute('put', '/api/crm/industries/:key/config', requireAuth, (req, res) => {
      const body = req.body || {};
      const existing = db.prepare('SELECT id FROM industry_crm_config WHERE industry_key = ?').get(req.params.key);
      if (existing) {
        const setClauses = [];
        const values = [];
        for (const key of Object.keys(body)) {
          const val = typeof body[key] === 'object' ? JSON.stringify(body[key]) : body[key];
          setClauses.push(`${key} = ?`);
          values.push(val);
        }
        values.push(req.params.key);
        db.prepare(`UPDATE industry_crm_config SET ${setClauses.join(', ')} WHERE industry_key = ?`).run(values);
      } else {
        const id = (req.params.key) + '_' + Date.now();
        const cols = ['id','industry_key', ...Object.keys(body)];
        const vals = [id, req.params.key, ...Object.values(body).map(v => typeof v === 'object' ? JSON.stringify(v) : v)];
        const placeholders = cols.map(() => '?').join(',');
        db.prepare(`INSERT INTO industry_crm_config (${cols.join(',')}) VALUES (${placeholders})`).run(vals);
      }
      res.json({ ok: true });
    });

    // Industry customer data CRUD
    const industryTables = {
      medical: 'industry_crm_medical',
      realestate: 'industry_crm_realestate',
      hospitality: 'industry_crm_hospitality',
      donations: 'industry_crm_donations',
      automotive: 'industry_crm_automotive',
      education: 'industry_crm_education',
      insurance: 'industry_crm_insurance'
    };

    for (const [key, table] of Object.entries(industryTables)) {
      registerRoute('post', `/api/crm/industries/:key/customer/:id/${key}`, requireAuth, (req, res) => {
        const id = req.params.id;
        const body = req.body || {};
        const row = db.prepare(`SELECT id FROM ${table} WHERE customer_id = ?`).get(id);
        if (row) {
          const setClauses = [];
          const values = [];
          for (const k of Object.keys(body)) {
            setClauses.push(`${k} = ?`);
            values.push(typeof body[k] === 'object' ? JSON.stringify(body[k]) : body[k]);
          }
          values.push(id);
          db.prepare(`UPDATE ${table} SET ${setClauses.join(', ')} WHERE customer_id = ?`).run(values);
        } else {
          const cols = ['id', 'customer_id', ...Object.keys(body)];
          const vals = [uuidv4(), id, ...Object.values(body).map(v => typeof v === 'object' ? JSON.stringify(v) : v)];
          const placeholders = cols.map(() => '?').join(',');
          db.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`).run(vals);
        }
        res.json({ ok: true });
      });

      registerRoute('get', `/api/crm/industries/:key/customer/:id/${key}`, requireAuth, (req, res) => {
        const row = db.prepare(`SELECT * FROM ${table} WHERE customer_id = ?`).get(req.params.id);
        res.json(row || null);
      });
    }

    // Bulk actions
    registerRoute('get', '/api/crm/industries/:key/customers/due', requireAuth, (req, res) => {
      const today = new Date().toISOString().slice(0, 10);
      const results = [];
      for (const [key, table] of Object.entries(industryTables)) {
        const info = db.prepare(`PRAGMA table_info(${table})`).all();
        const dateCols = info.filter(c => c.type === 'TEXT' && c.name.includes('date')).map(c => c.name);
        for (const col of dateCols) {
          const rows = db.prepare(`SELECT * FROM ${table} WHERE ${col} <= ?`).all(today);
          rows.forEach(r => { r._industry = key; r._due_field = col; results.push(r); });
        }
      }
      res.json(results);
    });

    registerRoute('get', '/api/crm/industries/:key/customers/vip', requireAuth, (req, res) => {
      const results = [];
      for (const [key, table] of Object.entries(industryTables)) {
        try {
          const rows = db.prepare(`SELECT * FROM ${table} WHERE vip_status = 1`).all();
          rows.forEach(r => { r._industry = key; results.push(r); });
        } catch (e) { /* skip tables without vip_status */ }
      }
      res.json(results);
    });

    registerRoute('get', '/api/crm/industries/:key/pipeline', requireAuth, (req, res) => {
      const config = db.prepare('SELECT pipeline_stages FROM industry_crm_config WHERE industry_key = ?').get(req.params.key);
      const stages = config ? JSON.parse(config.pipeline_stages) : getDefaultIndustryCRMConfig(req.params.key).pipeline_stages;
      const pipeline = stages.map((name, idx) => ({ stage: name, order: idx + 1, count: 0 }));
      res.json({ industry: req.params.key, pipeline });
    });

  },
};
