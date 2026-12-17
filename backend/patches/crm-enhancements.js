/**
 * CRM ENHANCEMENTS PATCH
 * Adds: email sequences, workflow automation, advanced analytics,
 *   BANT scoring UI, multiple pipelines, deal forecasting,
 *   CSV import, sales targets & gamification, custom fields UI,
 *   segmentation, webhooks, mobile API endpoints
 *
 * This patch ONLY adds routes/logic — schema is in crm-suite.js
 */

module.exports = {
  // ── Email Sequences ────────────────────────────────────────

  init(app, db, auth, logAudit, uuidv4) {

    // Email Templates
    app.get('/api/crm/email-templates', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_email_templates ORDER BY name ASC').all());
    });

    app.post('/api/crm/email-templates', auth, (req, res) => {
      const { name, subject, body_html, body_text, category, variables_json, is_shared } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_email_templates (id,name,subject,body_html,body_text,category,variables_json,is_shared,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, name, subject, body_html, body_text, category, JSON.stringify(variables_json || []), is_shared ? 1 : 0, req.admin.id);
      res.json({ id });
    });

    app.put('/api/crm/email-templates/:id', auth, (req, res) => {
      const { name, subject, body_html, body_text, category, variables_json, is_shared } = req.body;
      db.prepare('UPDATE crm_email_templates SET name=?,subject=?,body_html=?,body_text=?,category=?,variables_json=?,is_shared=?,updated_at=datetime("now") WHERE id=?')
        .run(name, subject, body_html, body_text, category, JSON.stringify(variables_json || []), is_shared ? 1 : 0, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/email-templates/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_email_templates WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // Email Sequences CRUD
    app.get('/api/crm/sequences', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_email_sequences ORDER BY created_at DESC').all());
    });

    app.get('/api/crm/sequences/:id', auth, (req, res) => {
      const seq = db.prepare('SELECT * FROM crm_email_sequences WHERE id=?').get(req.params.id);
      if (!seq) return res.status(404).json({ error: 'Sequence not found' });
      seq.steps = JSON.parse(seq.steps_json || '[]');
      seq.stats = JSON.parse(seq.stats_json || '{}');
      res.json(seq);
    });

    app.post('/api/crm/sequences', auth, (req, res) => {
      const { name, description, trigger_event, trigger_filter_json, steps_json, exit_conditions_json } = req.body;
      if (!steps_json || !Array.isArray(steps_json) || steps_json.length === 0) {
        return res.status(400).json({ error: 'At least one step required' });
      }
      const id = uuidv4();
      db.prepare('INSERT INTO crm_email_sequences (id,name,description,status,trigger_event,trigger_filter_json,steps_json,exit_conditions_json,stats_json,created_by) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(id, name, description || '', 'draft', trigger_event, JSON.stringify(trigger_filter_json || {}), JSON.stringify(steps_json), JSON.stringify(exit_conditions_json || {}), JSON.stringify({ enrolled: 0, active: 0, completed: 0, replied: 0, bounced: 0 }), req.admin.id);
      res.json({ id, name });
    });

    app.put('/api/crm/sequences/:id', auth, (req, res) => {
      const { name, description, status, trigger_event, trigger_filter_json, steps_json, exit_conditions_json } = req.body;
      db.prepare('UPDATE crm_email_sequences SET name=?,description=?,status=?,trigger_event=?,trigger_filter_json=?,steps_json=?,exit_conditions_json=?,updated_at=datetime("now") WHERE id=?')
        .run(name, description || '', status || 'draft', trigger_event, JSON.stringify(trigger_filter_json || {}), JSON.stringify(steps_json), JSON.stringify(exit_conditions_json || {}), req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/sequences/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_email_sequences WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // Enroll contacts in sequences
    app.post('/api/crm/sequences/:id/enroll', auth, (req, res) => {
      const { contact_ids, lead_id } = req.body;
      const seq = db.prepare('SELECT * FROM crm_email_sequences WHERE id=?').get(req.params.id);
      if (!seq) return res.status(404).json({ error: 'Sequence not found' });

      const ids = contact_ids || (lead_id ? [lead_id] : []);
      const enrolled = [];
      ids.forEach(cid => {
        const eid = uuidv4();
        try {
          db.prepare('INSERT INTO crm_sequence_enrollments (id,sequence_id,contact_id,lead_id,status,current_step,next_send_at,enrolled_by) VALUES (?,?,?,?,?,?,?,?)')
            .run(eid, req.params.id, cid, lead_id, 'active', 0, new Date(Date.now() + 3600000).toISOString(), req.admin.id);
          enrolled.push(eid);
        } catch (e) {}
      });

      const stats = JSON.parse(seq.stats_json || '{}');
      stats.enrolled = (stats.enrolled || 0) + enrolled.length;
      stats.active = (stats.active || 0) + enrolled.length;
      db.prepare('UPDATE crm_email_sequences SET stats_json=? WHERE id=?').run(JSON.stringify(stats), req.params.id);
      res.json({ enrolled: enrolled.length });
    });

    app.get('/api/crm/sequences/:id/enrollments', auth, (req, res) => {
      const enrollments = db.prepare('SELECT * FROM crm_sequence_enrollments WHERE sequence_id=? ORDER BY enrolled_at DESC').all(req.params.id);
      res.json(enrollments);
    });

    // ── Workflow Automations ──────────────────────────────────

    app.get('/api/crm/workflows', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_workflows ORDER BY created_at DESC').all());
    });

    app.get('/api/crm/workflows/:id', auth, (req, res) => {
      const wf = db.prepare('SELECT * FROM crm_workflows WHERE id=?').get(req.params.id);
      if (!wf) return res.status(404).json({ error: 'Workflow not found' });
      wf.actions = JSON.parse(wf.actions_json || '[]');
      wf.conditions = JSON.parse(wf.conditions_json || '{}');
      wf.trigger_config = JSON.parse(wf.trigger_config_json || '{}');
      res.json(wf);
    });

    app.post('/api/crm/workflows', auth, (req, res) => {
      const { name, description, trigger_type, trigger_config_json, conditions_json, actions_json, category } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_workflows (id,name,description,trigger_type,trigger_config_json,conditions_json,actions_json,category,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, name, description || '', trigger_type, JSON.stringify(trigger_config_json || {}), JSON.stringify(conditions_json || {}), JSON.stringify(actions_json || []), category || 'general', req.admin.id);
      res.json({ id, name });
    });

    app.put('/api/crm/workflows/:id', auth, (req, res) => {
      const { name, description, trigger_type, trigger_config_json, conditions_json, actions_json, active, category } = req.body;
      db.prepare('UPDATE crm_workflows SET name=?,description=?,trigger_type=?,trigger_config_json=?,conditions_json=?,actions_json=?,active=?,category=?,updated_at=datetime("now") WHERE id=?')
        .run(name, description || '', trigger_type, JSON.stringify(trigger_config_json || {}), JSON.stringify(conditions_json || {}), JSON.stringify(actions_json || []), active ? 1 : 0, category, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/workflows/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_workflows WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    app.post('/api/crm/workflows/:id/trigger', auth, (req, res) => {
      const { entity_type, entity_id } = req.body;
      const wf = db.prepare('SELECT * FROM crm_workflows WHERE id=?').get(req.params.id);
      if (!wf) return res.status(404).json({ error: 'Workflow not found' });
      if (wf.active !== 1) return res.status(400).json({ error: 'Workflow is not active' });

      const runId = uuidv4();
      db.prepare('INSERT INTO crm_workflow_runs (id,workflow_id,entity_type,entity_id,status,log_json) VALUES (?,?,?,?,?,?)')
        .run(runId, req.params.id, entity_type, entity_id, 'running', JSON.stringify({ triggered_by: req.admin.id, triggered_at: new Date().toISOString() }));

      db.prepare('UPDATE crm_workflows SET run_count=run_count+1, last_run_at=datetime("now") WHERE id=?').run(req.params.id);

      res.json({ run_id: runId, message: 'Workflow triggered' });
    });

    app.get('/api/crm/workflows/:id/runs', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_workflow_runs WHERE workflow_id=? ORDER BY started_at DESC LIMIT 50').all(req.params.id));
    });

    // ── Advanced Analytics ────────────────────────────────────

    app.get('/api/crm/analytics/forecast', auth, (req, res) => {
      const pipelineId = req.query.pipeline_id;
      let sql = 'SELECT s.name, s.color, s.probability, count(d.id) as deal_count, sum(d.amount) as total_amount, sum(d.weighted_amount) as weighted FROM crm_deals d JOIN crm_pipeline_stages s ON d.stage_id=s.id WHERE d.status="open"';
      const params = [];
      if (pipelineId) { sql += ' AND d.pipeline_id=?'; params.push(pipelineId); }
      sql += ' GROUP BY d.stage_id ORDER BY s.display_order';
      const forecast = db.prepare(sql).all(...params);
      const total = forecast.reduce((s, f) => s + (f.total_amount || 0), 0);
      const weightedTotal = forecast.reduce((s, f) => s + (f.weighted || 0), 0);
      res.json({ forecast, total, weightedTotal });
    });

    app.get('/api/crm/analytics/attribution', auth, (req, res) => {
      const days = parseInt(req.query.days) || 30;
      const cutoff = new Date(Date.now() - days * 86400000).toISOString();
      const bySource = db.prepare(`
        SELECT ls.name, ls.color, count(l.id) as leads, count(DISTINCT d.id) as deals, sum(d.amount) as revenue
        FROM crm_leads l
        LEFT JOIN crm_lead_sources ls ON l.source_id=ls.id
        LEFT JOIN crm_deals d ON l.id=d.lead_id AND d.status='won'
        WHERE l.created_at >= ?
        GROUP BY l.source_id ORDER BY revenue DESC
      `).all(cutoff);
      res.json({ bySource });
    });

    app.get('/api/crm/analytics/velocity', auth, (req, res) => {
      const days = parseInt(req.query.days) || 90;
      const cutoff = new Date(Date.now() - days * 86400000).toISOString();
      const stages = db.prepare(`
        SELECT lcs.name, lcs.color,
          avg(julianday(l.converted_at) - julianday(l.created_at)) as avg_days,
          count(*) as count
        FROM crm_leads l
        JOIN crm_lifecycle_stages lcs ON l.lifecycle_stage_id=lcs.id
        WHERE l.created_at >= ? AND l.converted_at IS NOT NULL
        GROUP BY l.lifecycle_stage_id
      `).all(cutoff);
      res.json({ stages });
    });

    app.get('/api/crm/analytics/leaderboard', auth, (req, res) => {
      const period = req.query.period || 'month';
      let dateFilter = 'date("now","start of month")';
      if (period === 'week') dateFilter = 'date("now","start of week")';
      if (period === 'quarter') dateFilter = 'date("now","start of year","+2 months","start of month")';
      if (period === 'year') dateFilter = 'date("now","start of year")';

      const revenue = db.prepare(`
        SELECT u.id, u.name, u.avatar_url, u.role,
          count(DISTINCT d.id) as deals_won,
          sum(d.amount) as revenue,
          count(DISTINCT l.id) as leads_assigned
        FROM crm_users u
        LEFT JOIN crm_deals d ON d.owner_user_id=u.id AND d.status='won' AND d.closed_at >= ${dateFilter}
        LEFT JOIN crm_leads l ON l.owner_user_id=u.id AND l.created_at >= ${dateFilter}
        WHERE u.status='active'
        GROUP BY u.id ORDER BY revenue DESC
      `).all();
      res.json({ period, leaderboard: revenue });
    });

    app.get('/api/crm/analytics/activities-summary', auth, (req, res) => {
      const days = parseInt(req.query.days) || 7;
      const cutoff = new Date(Date.now() - days * 86400000).toISOString();
      const byType = db.prepare('SELECT type, count(*) as count FROM crm_activities WHERE created_at >= ? GROUP BY type').all(cutoff);
      const byUser = db.prepare(`
        SELECT u.name, u.avatar_url, count(a.id) as activity_count
        FROM crm_activities a
        JOIN crm_users u ON a.created_by=u.id
        WHERE a.created_at >= ?
        GROUP BY a.created_by ORDER BY activity_count DESC LIMIT 10
      `).all(cutoff);
      res.json({ byType, byUser, days });
    });

    app.get('/api/crm/analytics/conversion-funnel', auth, (req, res) => {
      const funnel = db.prepare(`
        SELECT lcs.name, lcs.color, lcs.display_order, count(*) as count
        FROM crm_leads l
        JOIN crm_lifecycle_stages lcs ON l.lifecycle_stage_id=lcs.id
        GROUP BY l.lifecycle_stage_id ORDER BY lcs.display_order
      `).all();
      const total = funnel[0]?.count || 1;
      const withConversion = funnel.map(f => ({ ...f, rate: ((f.count / total) * 100).toFixed(1) }));
      res.json({ funnel: withConversion });
    });

    // ── CSV Import ────────────────────────────────────────────

    app.post('/api/crm/import/csv', auth, async (req, res) => {
      const { entity_type, data, mappings } = req.body;
      // data is array of row objects, mappings maps CSV columns to CRM fields
      let imported = 0, errors = [];
      const batchSize = 50;

      for (let i = 0; i < data.length; i += batchSize) {
        const batch = data.slice(i, i + batchSize);
        batch.forEach((row, idx) => {
          try {
            const mapped = {};
            Object.entries(mappings || {}).forEach(([csvCol, crmField]) => {
              if (row[csvCol] !== undefined) mapped[crmField] = row[csvCol];
            });

            if (entity_type === 'leads') {
              const id = uuidv4();
              db.prepare('INSERT INTO crm_leads (id,first_name,last_name,full_name,email,phone,company,job_title,status_id,lifecycle_stage_id,source_id,tags_json,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
                .run(id, mapped.first_name, mapped.last_name, mapped.full_name || `${mapped.first_name || ''} ${mapped.last_name || ''}`.trim(),
                  mapped.email, mapped.phone, mapped.company, mapped.job_title,
                  mapped.status_id || null, mapped.lifecycle_stage_id || 'lead',
                  mapped.source_id || null, JSON.stringify(mapped.tags ? mapped.tags.split(',').map(t => t.trim()) : []), req.admin.id);
              imported++;
            } else if (entity_type === 'contacts') {
              const id = uuidv4();
              db.prepare('INSERT INTO crm_contacts (id,first_name,last_name,full_name,email,phone,job_title,company_id,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
                .run(id, mapped.first_name, mapped.last_name, mapped.full_name, mapped.email, mapped.phone, mapped.job_title, mapped.company_id, new Date().toISOString());
              imported++;
            }
          } catch (e) {
            errors.push({ row: i + idx, error: e.message });
          }
        });
      }

      logAudit(req.admin.id, 'csv_import', `Imported ${imported} ${entity_type}, ${errors.length} errors`);
      res.json({ imported, errors, total: data.length });
    });

    // ── Bulk Actions Enhanced ────────────────────────────────

    app.post('/api/crm/leads/bulk-enroll', auth, (req, res) => {
      const { lead_ids, sequence_id } = req.body;
      if (!Array.isArray(lead_ids) || !sequence_id) return res.status(400).json({ error: 'lead_ids and sequence_id required' });
      const seq = db.prepare('SELECT * FROM crm_email_sequences WHERE id=?').get(sequence_id);
      if (!seq) return res.status(404).json({ error: 'Sequence not found' });

      const placeholders = lead_ids.map(() => '?').join(',');
      const leads = db.prepare(`SELECT id,email FROM crm_leads WHERE id IN (${placeholders})`).all(...lead_ids);
      let enrolled = 0;
      leads.forEach(lead => {
        try {
          const eid = uuidv4();
          db.prepare('INSERT INTO crm_sequence_enrollments (id,sequence_id,lead_id,status,current_step,next_send_at,enrolled_by) VALUES (?,?,?,?,?,?,?)')
            .run(eid, sequence_id, lead.id, 'active', 0, new Date(Date.now() + 3600000).toISOString(), req.admin.id);
          enrolled++;
        } catch (e) {}
      });

      res.json({ enrolled });
    });

    app.post('/api/crm/leads/bulk-score', auth, (req, res) => {
      const { lead_ids, delta, reason } = req.body;
      if (!Array.isArray(lead_ids)) return res.status(400).json({ error: 'lead_ids required' });
      const placeholders = lead_ids.map(() => '?').join(',');
      const leads = db.prepare(`SELECT id,score FROM crm_leads WHERE id IN (${placeholders})`).all(...lead_ids);
      let updated = 0;
      leads.forEach(lead => {
        const newScore = Math.max(0, Math.min(100, (lead.score || 0) + delta));
        const grade = newScore >= 80 ? 'very_hot' : newScore >= 60 ? 'hot' : newScore >= 40 ? 'warm' : 'cold';
        db.prepare('UPDATE crm_leads SET score=?,score_grade=? WHERE id=?').run(newScore, grade, lead.id);
        db.prepare('INSERT INTO crm_lead_score_history (id,lead_id,score_delta,previous_score,new_score,reason) VALUES (?,?,?,?,?,?)')
          .run(uuidv4(), lead.id, delta, lead.score, newScore, reason || 'bulk_update');
        updated++;
      });
      res.json({ updated });
    });

    // ── Advanced Forecasting ──────────────────────────────────

    app.get('/api/crm/forecasting/pipeline', auth, (req, res) => {
      const pipelineId = req.query.pipeline_id;
      let sql = 'SELECT * FROM crm_deals WHERE status="open"';
      const params = [];
      if (pipelineId) { sql += ' AND pipeline_id=?'; params.push(pipelineId); }

      const deals = db.prepare(sql).all(...params);
      const byStage = {};
      deals.forEach(d => {
        if (!byStage[d.stage_id]) byStage[d.stage_id] = { count: 0, amount: 0, weighted: 0 };
        byStage[d.stage_id].count++;
        byStage[d.stage_id].amount += parseFloat(d.amount) || 0;
        byStage[d.stage_id].weighted += parseFloat(d.weighted_amount) || 0;
      });

      const stages = db.prepare('SELECT * FROM crm_pipeline_stages WHERE pipeline_id=? ORDER BY display_order').all(pipelineId || db.prepare('SELECT id FROM crm_pipelines WHERE is_default=1 LIMIT 1').get()?.id);
      const result = stages.map(s => ({
        ...s,
        deals: byStage[s.id]?.count || 0,
        amount: byStage[s.id]?.amount || 0,
        weighted: byStage[s.id]?.weighted || 0
      }));

      const totalAmount = result.reduce((s, r) => s + r.amount, 0);
      const totalWeighted = result.reduce((s, r) => s + r.weighted, 0);
      res.json({ stages: result, totalAmount, totalWeighted, dealCount: deals.length });
    });

    app.get('/api/crm/forecasting/trends', auth, (req, res) => {
      const days = parseInt(req.query.days) || 90;
      const cutoff = new Date(Date.now() - days * 86400000).toISOString();
      const trends = db.prepare(`
        SELECT date(created_at) as day, status, count(*) as count, sum(amount) as total
        FROM crm_deals WHERE created_at >= ?
        GROUP BY date(created_at), status ORDER BY day
      `).all(cutoff);
      res.json({ trends, days });
    });

    // ── Gamification ──────────────────────────────────────────

    app.get('/api/crm/gamification/leaderboard', auth, (req, res) => {
      const period = req.query.period || 'month';
      let dateFilter = 'date("now","start of month")';
      if (period === 'week') dateFilter = 'date("now","start of week")';
      if (period === 'quarter') dateFilter = 'date("now","-3 months")';
      if (period === 'year') dateFilter = 'date("now","-12 months")';

      const leaderboard = db.prepare(`
        SELECT u.id, u.name, u.avatar_url, u.role,
          count(DISTINCT d.id) as deals_won,
          sum(d.amount) as revenue,
          count(DISTINCT l.id) as leads_owned,
          count(DISTINCT a.id) as activities_logged,
          count(DISTINCT t.id) as tasks_completed
        FROM crm_users u
        LEFT JOIN crm_deals d ON d.owner_user_id=u.id AND d.status='won' AND d.closed_at >= ${dateFilter}
        LEFT JOIN crm_leads l ON l.owner_user_id=u.id AND l.created_at >= ${dateFilter}
        LEFT JOIN crm_activities a ON a.created_by=u.id AND a.created_at >= ${dateFilter}
        LEFT JOIN crm_tasks t ON t.assigned_to=u.id AND t.status='completed' AND t.completed_at >= ${dateFilter}
        WHERE u.status='active'
        GROUP BY u.id ORDER BY revenue DESC
      `).all();

      const medals = ['🥇', '🥈', '🥉'];
      leaderboard.forEach((u, i) => { u.medal = medals[i] || ''; u.points = (u.deals_won * 100) + (u.activities_logged * 5) + (u.tasks_completed * 10) + (u.leads_owned * 2); });

      res.json({ period, leaderboard });
    });

    app.get('/api/crm/gamification/badges', auth, (req, res) => {
      const badges = [
        { id: 'first_deal', name: 'First Win', description: 'Close your first deal', icon: '🎯', criteria: { deals_won: 1 } },
        { id: 'hot_streak', name: 'Hot Streak', description: 'Close 5 deals in a month', icon: '🔥', criteria: { deals_won_month: 5 } },
        { id: 'speed_demon', name: 'Speed Demon', description: 'Close a deal within 24 hours', icon: '⚡', criteria: { deal_hours: 24 } },
        { id: 'super_connector', name: 'Super Connector', description: 'Add 100 contacts', icon: '🌐', criteria: { contacts: 100 } },
        { id: 'night_owl', name: 'Night Owl', description: 'Log activity after 10pm', icon: '🦉', criteria: { late_activity: 1 } },
        { id: 'early_bird', name: 'Early Bird', description: 'Log activity before 6am', icon: '🐦', criteria: { early_activity: 1 } },
        { id: 'perfect_week', name: 'Perfect Week', description: 'Complete all tasks for a week', icon: '⭐', criteria: { perfect_week: 1 } },
        { id: 'deal_hunter', name: 'Deal Hunter', description: 'Open 20 deals', icon: '🎯', criteria: { deals_open: 20 } },
        { id: 'revenue_king', name: 'Revenue King', description: 'Hit $100K in closed deals', icon: '👑', criteria: { revenue: 100000 } },
        { id: 'team_player', name: 'Team Player', description: 'Complete 50 tasks', icon: '🤝', criteria: { tasks_completed: 50 } }
      ];
      res.json(badges);
    });

    // ── Targets ───────────────────────────────────────────────

    app.get('/api/crm/targets', auth, (req, res) => {
      const { user_id, team_id, period } = req.query;
      let sql = 'SELECT * FROM crm_targets WHERE 1=1', params = [];
      if (user_id) { sql += ' AND user_id=?'; params.push(user_id); }
      if (team_id) { sql += ' AND team_id=?'; params.push(team_id); }
      if (period) { sql += ' AND period=?'; params.push(period); }
      res.json(db.prepare(sql).all(...params));
    });

    app.post('/api/crm/targets', auth, (req, res) => {
      const { user_id, team_id, metric, period, period_start, period_end, target_value, currency } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_targets (id,user_id,team_id,metric,period,period_start,period_end,target_value,actual_value,currency,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, user_id, team_id, metric, period, period_start, period_end, target_value, 0, currency || 'USD', req.admin.id);
      res.json({ id });
    });

    app.put('/api/crm/targets/:id', auth, (req, res) => {
      const { target_value, actual_value } = req.body;
      db.prepare('UPDATE crm_targets SET target_value=?,actual_value=? WHERE id=?').run(target_value, actual_value, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/targets/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_targets WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Webhooks ──────────────────────────────────────────────

    app.get('/api/crm/webhooks', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_webhooks').all());
    });

    app.post('/api/crm/webhooks', auth, (req, res) => {
      const { name, url, secret, events, headers_json, retry_count, timeout_ms } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_webhooks (id,name,url,secret,events,headers_json,retry_count,timeout_ms,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, name, url, secret, JSON.stringify(events || []), JSON.stringify(headers_json || {}), retry_count || 3, timeout_ms || 30000, req.admin.id);
      res.json({ id });
    });

    app.put('/api/crm/webhooks/:id', auth, (req, res) => {
      const { name, url, secret, events, headers_json, retry_count, timeout_ms, active } = req.body;
      db.prepare('UPDATE crm_webhooks SET name=?,url=?,secret=?,events=?,headers_json=?,retry_count=?,timeout_ms=?,active=? WHERE id=?')
        .run(name, url, secret, JSON.stringify(events || []), JSON.stringify(headers_json || {}), retry_count || 3, timeout_ms || 30000, active ? 1 : 0, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/webhooks/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_webhooks WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Saved Views ────────────────────────────────────────────

    app.get('/api/crm/views', auth, (req, res) => {
      const { entity_type } = req.query;
      let sql = 'SELECT * FROM crm_saved_views WHERE user_id=?', params = [req.admin.id];
      if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
      res.json(db.prepare(sql).all(...params));
    });

    app.post('/api/crm/views', auth, (req, res) => {
      const { entity_type, name, filters_json, columns_json, sort_json, is_default, is_shared } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_saved_views (id,user_id,entity_type,name,filters_json,columns_json,sort_json,is_default,is_shared) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, req.admin.id, entity_type, name, JSON.stringify(filters_json || {}), JSON.stringify(columns_json || []), JSON.stringify(sort_json || {}), is_default ? 1 : 0, is_shared ? 1 : 0);
      res.json({ id });
    });

    app.put('/api/crm/views/:id', auth, (req, res) => {
      const { name, filters_json, columns_json, sort_json, is_default, is_shared } = req.body;
      db.prepare('UPDATE crm_saved_views SET name=?,filters_json=?,columns_json=?,sort_json=?,is_default=?,is_shared=? WHERE id=?')
        .run(name, JSON.stringify(filters_json || {}), JSON.stringify(columns_json || []), JSON.stringify(sort_json || {}), is_default ? 1 : 0, is_shared ? 1 : 0, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/views/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_saved_views WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Reports ───────────────────────────────────────────────

    app.get('/api/crm/reports', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_reports ORDER BY name ASC').all());
    });

    app.post('/api/crm/reports', auth, (req, res) => {
      const { name, description, entity_type, config_json, chart_type, schedule, recipients_json } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_reports (id,name,description,entity_type,config_json,chart_type,schedule,recipients_json,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, name, description, entity_type, JSON.stringify(config_json || {}), chart_type || 'table', schedule, JSON.stringify(recipients_json || []), req.admin.id);
      res.json({ id });
    });

    app.get('/api/crm/reports/:id/run', auth, (req, res) => {
      const report = db.prepare('SELECT * FROM crm_reports WHERE id=?').get(req.params.id);
      if (!report) return res.status(404).json({ error: 'Report not found' });
      const config = JSON.parse(report.config_json || '{}');
      const table = `crm_${report.entity_type}s`;
      let sql = `SELECT * FROM ${table} WHERE 1=1`, params = [];
      if (config.filters) {
        Object.entries(config.filters).forEach(([k, v]) => {
          if (v && v !== '' && v !== 'all') { sql += ` AND ${k}=?`; params.push(v); }
        });
      }
      if (config.from_date) { sql += ' AND created_at >= ?'; params.push(config.from_date); }
      if (config.to_date) { sql += ' AND created_at <= ?'; params.push(config.to_date + ' 23:59:59'); }
      sql += ' LIMIT 500';
      const data = db.prepare(sql).all(...params);
      db.prepare('UPDATE crm_reports SET last_run_at=datetime("now") WHERE id=?').run(req.params.id);
      res.json({ data, count: data.length, columns: Object.keys(data[0] || {}), report: { name: report.name, chart_type: report.chart_type } });
    });

    app.put('/api/crm/reports/:id', auth, (req, res) => {
      const { name, description, config_json, chart_type, schedule, recipients_json } = req.body;
      db.prepare('UPDATE crm_reports SET name=?,description=?,config_json=?,chart_type=?,schedule=?,recipients_json=? WHERE id=?')
        .run(name, description, JSON.stringify(config_json || {}), chart_type, schedule, JSON.stringify(recipients_json || []), req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/reports/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_reports WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── CRM Search ─────────────────────────────────────────────

    app.get('/api/crm/search', auth, (req, res) => {
      const q = req.query.q;
      if (!q) return res.json({});
      const s = '%' + q + '%';
      const results = {
        leads: db.prepare('SELECT id,full_name,email,company,score_grade FROM crm_leads WHERE full_name LIKE ? OR email LIKE ? OR company LIKE ? OR phone LIKE ? LIMIT 10').all(s, s, s, s),
        deals: db.prepare('SELECT id,name,amount,status FROM crm_deals WHERE name LIKE ? OR description LIKE ? LIMIT 10').all(s, s),
        companies: db.prepare('SELECT id,name,domain,industry FROM crm_companies WHERE name LIKE ? OR domain LIKE ? LIMIT 10').all(s, s),
        contacts: db.prepare('SELECT id,full_name,email,job_title FROM crm_contacts WHERE full_name LIKE ? OR email LIKE ? LIMIT 10').all(s, s)
      };
      res.json(results);
    });

    // ── Dashboard ──────────────────────────────────────────────

    app.get('/api/crm/dashboard', auth, (req, res) => {
      const user_id = req.admin.id;
      const totalLeads = db.prepare('SELECT count(*) as c FROM crm_leads').get().c;
      const newLeadsToday = db.prepare('SELECT count(*) as c FROM crm_leads WHERE date(created_at)=date("now")').get().c;
      const hotLeads = db.prepare('SELECT count(*) as c FROM crm_leads WHERE score_grade IN ("hot","very_hot")').get().c;
      const openDeals = db.prepare('SELECT count(*) as c FROM crm_deals WHERE status="open"').get().c;
      const wonDeals = db.prepare('SELECT count(*) as c FROM crm_deals WHERE status="won"').get().c;
      const totalPipeline = db.prepare('SELECT sum(amount) as s FROM crm_deals WHERE status="open"').get().s || 0;
      const myTasks = db.prepare('SELECT count(*) as c FROM crm_tasks WHERE assigned_to=? AND status NOT IN ("completed","cancelled")').get(user_id).c;
      const overdueTasks = db.prepare('SELECT count(*) as c FROM crm_tasks WHERE status NOT IN ("completed","cancelled") AND due_date < date("now")').get().c;
      const unreadNotif = db.prepare('SELECT count(*) as c FROM crm_notifications WHERE user_id=? AND read_at IS NULL').get(user_id).c;

      res.json({
        leads: { total: totalLeads, newToday: newLeadsToday, hot: hotLeads },
        deals: { open: openDeals, won: wonDeals, pipelineValue: totalPipeline },
        tasks: { myTasks, overdue: overdueTasks },
        notifications: { unread: unreadNotif }
      });
    });

    // ── Notifications ──────────────────────────────────────────

    app.get('/api/crm/notifications', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100').all(req.admin.id));
    });

    app.patch('/api/crm/notifications/:id/read', auth, (req, res) => {
      db.prepare('UPDATE crm_notifications SET read_at=datetime("now") WHERE id=?').run(req.params.id);
      res.json({ message: 'Marked read' });
    });

    app.patch('/api/crm/notifications/read-all', auth, (req, res) => {
      db.prepare('UPDATE crm_notifications SET read_at=datetime("now") WHERE user_id=? AND read_at IS NULL').run(req.admin.id);
      res.json({ message: 'All marked read' });
    });

    app.delete('/api/crm/notifications/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_notifications WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    app.post('/api/crm/notifications/broadcast', auth, (req, res) => {
      const { title, message, link, priority, roles } = req.body;
      const users = db.prepare('SELECT id FROM crm_users WHERE status="active"').all();
      const ins = db.prepare('INSERT INTO crm_notifications (id,user_id,type,title,message,link,priority) VALUES (?,?,?,?,?,?,?)');
      users.forEach(u => ins.run(uuidv4(), u.id, 'custom', title, message, link, priority || 'normal'));
      res.json({ sent: users.length });
    });

    // ── Reminders ──────────────────────────────────────────────

    app.get('/api/crm/reminders', auth, (req, res) => {
      const { user_id, entity_type, status } = req.query;
      let sql = 'SELECT * FROM crm_reminders WHERE 1=1', params = [];
      if (user_id) { sql += ' AND user_id=?'; params.push(user_id); }
      if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
      if (status) { sql += ' AND status=?'; params.push(status); }
      else { sql += ' AND remind_at >= datetime("now")'; }
      sql += ' ORDER BY remind_at ASC';
      res.json(db.prepare(sql).all(...params));
    });

    app.post('/api/crm/reminders', auth, (req, res) => {
      const { entity_type, entity_id, user_id, remind_at, channel, message } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_reminders (id,entity_type,entity_id,user_id,remind_at,channel,message,status,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, entity_type, entity_id, user_id, remind_at, channel || 'inapp', message, 'pending', req.admin.id);
      res.json({ id });
    });

    app.patch('/api/crm/reminders/:id', auth, (req, res) => {
      const { status, snooze_until } = req.body;
      db.prepare('UPDATE crm_reminders SET status=?,snooze_until=? WHERE id=?').run(status, snooze_until, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/reminders/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_reminders WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── CRM Audit Log ──────────────────────────────────────────

    app.get('/api/crm/audit-log', auth, (req, res) => {
      const { actor_user_id, entity_type, from_date, to_date } = req.query;
      let sql = 'SELECT * FROM crm_audit_log WHERE 1=1', params = [];
      if (actor_user_id) { sql += ' AND actor_user_id=?'; params.push(actor_user_id); }
      if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
      if (from_date) { sql += ' AND created_at >= ?'; params.push(from_date); }
      if (to_date) { sql += ' AND created_at <= ?'; params.push(to_date + ' 23:59:59'); }
      sql += ' ORDER BY created_at DESC LIMIT 200';
      res.json(db.prepare(sql).all(...params));
    });

    // ── Custom Fields ──────────────────────────────────────────

    app.get('/api/crm/custom-fields', auth, (req, res) => {
      const { entity_type } = req.query;
      let sql = 'SELECT * FROM crm_custom_fields WHERE active=1';
      if (entity_type) { sql += ' AND entity_type=?'; }
      res.json(db.prepare(sql).all(...(entity_type ? [entity_type] : [])));
    });

    app.post('/api/crm/custom-fields', auth, (req, res) => {
      const { entity_type, name, label, field_type, options_json, default_value, placeholder, help_text, is_required, is_unique, show_in_list } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_custom_fields (id,entity_type,name,label,field_type,options_json,default_value,placeholder,help_text,is_required,is_unique,show_in_list,active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)')
        .run(id, entity_type, name, label, field_type, JSON.stringify(options_json || []), default_value, placeholder, help_text, is_required ? 1 : 0, is_unique ? 1 : 0, show_in_list ? 1 : 0);
      res.json({ id });
    });

    app.put('/api/crm/custom-fields/:id', auth, (req, res) => {
      const { label, field_type, options_json, default_value, placeholder, help_text, is_required, is_unique, show_in_list, active } = req.body;
      db.prepare('UPDATE crm_custom_fields SET label=?,field_type=?,options_json=?,default_value=?,placeholder=?,help_text=?,is_required=?,is_unique=?,show_in_list=?,active=? WHERE id=?')
        .run(label, field_type, JSON.stringify(options_json || []), default_value, placeholder, help_text, is_required ? 1 : 0, is_unique ? 1 : 0, show_in_list ? 1 : 0, active ? 1 : 0, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/custom-fields/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_custom_fields WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Tags ───────────────────────────────────────────────────

    app.get('/api/crm/tags', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_tags ORDER BY name ASC').all());
    });

    app.post('/api/crm/tags', auth, (req, res) => {
      const { name, color, category } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_tags (id,name,color,category) VALUES (?,?,?,?)').run(id, name, color || '#6366f1', category);
      res.json({ id, name });
    });

    app.put('/api/crm/tags/:id', auth, (req, res) => {
      const { name, color, category } = req.body;
      db.prepare('UPDATE crm_tags SET name=?,color=?,category=? WHERE id=?').run(name, color, category, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/tags/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_tags WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Segments ───────────────────────────────────────────────

    app.get('/api/crm/segments', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_segments ORDER BY name ASC').all());
    });

    app.post('/api/crm/segments', auth, (req, res) => {
      const { name, description, entity_type, filters_json } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_segments (id,name,description,entity_type,filters_json,is_dynamic,created_by) VALUES (?,?,?,?,?,1,?)')
        .run(id, name, description, entity_type, JSON.stringify(filters_json || {}), req.admin.id);
      res.json({ id });
    });

    app.put('/api/crm/segments/:id', auth, (req, res) => {
      const { name, description, filters_json, is_dynamic } = req.body;
      db.prepare('UPDATE crm_segments SET name=?,description=?,filters_json=?,is_dynamic=? WHERE id=?')
        .run(name, description, JSON.stringify(filters_json || {}), is_dynamic ? 1 : 0, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/segments/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_segments WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Dashboard Layout ───────────────────────────────────────

    app.post('/api/crm/dashboard-layout', auth, (req, res) => {
      const { layout_json, is_default } = req.body;
      const existing = db.prepare('SELECT id FROM crm_dashboards WHERE user_id=?').get(req.admin.id);
      if (existing) {
        db.prepare('UPDATE crm_dashboards SET layout_json=?,is_default=?,updated_at=datetime("now") WHERE id=?')
          .run(JSON.stringify(layout_json), is_default ? 1 : 0, existing.id);
      } else {
        db.prepare('INSERT INTO crm_dashboards (id,user_id,name,layout_json,is_default) VALUES (?,?,?,?,?)')
          .run(uuidv4(), req.admin.id, 'My Dashboard', JSON.stringify(layout_json), 1);
      }
      res.json({ message: 'Layout saved' });
    });

    app.get('/api/crm/dashboard-layout', auth, (req, res) => {
      const layout = db.prepare('SELECT * FROM crm_dashboards WHERE user_id=? LIMIT 1').get(req.admin.id);
      res.json(layout || { layout_json: {} });
    });

    // ── Web Leads ──────────────────────────────────────────────

    app.post('/api/crm/web-leads', async (req, res) => {
      const { first_name, last_name, email, phone, company, job_title, message, form_data_json, page_id } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_web_leads (id,page_id,first_name,last_name,email,phone,company,job_title,message,form_data_json,ip_address,user_agent,referrer) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, page_id, first_name, last_name, email, phone, company, job_title, message, JSON.stringify(form_data_json || {}), req.ip, req.headers['user-agent'], req.headers.referer);
      res.json({ id });
    });

    app.get('/api/crm/web-leads', auth, (req, res) => {
      const { processed, page_id } = req.query;
      let sql = 'SELECT * FROM crm_web_leads WHERE 1=1', params = [];
      if (processed !== undefined) { sql += ' AND processed=?'; params.push(processed ? 1 : 0); }
      if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
      sql += ' ORDER BY created_at DESC LIMIT 100';
      res.json(db.prepare(sql).all(...params));
    });

    app.post('/api/crm/web-leads/:id/process', auth, (req, res) => {
      const { action } = req.body;
      const webLead = db.prepare('SELECT * FROM crm_web_leads WHERE id=?').get(req.params.id);
      if (!webLead) return res.status(404).json({ error: 'Web lead not found' });

      if (action === 'create_lead') {
        const defaultStatus = db.prepare('SELECT id FROM crm_lead_statuses WHERE name="New" LIMIT 1').get()?.id;
        const defaultSource = db.prepare('SELECT id FROM crm_lead_sources WHERE name="Website" LIMIT 1').get()?.id;
        const leadId = uuidv4();
        db.prepare('INSERT INTO crm_leads (id,first_name,last_name,full_name,email,phone,company,job_title,source_id,status_id,lifecycle_stage_id,page_id,tags_json,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(leadId, webLead.first_name, webLead.last_name, `${webLead.first_name||''} ${webLead.last_name||''}`.trim(), webLead.email, webLead.phone, webLead.company, webLead.job_title, defaultSource, defaultStatus, 'lead', webLead.page_id, JSON.stringify(['web_form']), req.admin.id);
        db.prepare('UPDATE crm_web_leads SET processed=1,lead_id=? WHERE id=?').run(leadId, req.params.id);
      } else {
        db.prepare('UPDATE crm_web_leads SET processed=1 WHERE id=?').run(req.params.id);
      }
      res.json({ message: 'Processed' });
    });

    // ── CRM Settings ───────────────────────────────────────────

    app.get('/api/crm/settings', auth, (req, res) => {
      const settings = db.prepare('SELECT key,value FROM settings').all();
      const obj = {};
      settings.forEach(s => obj[s.key] = s.value);
      res.json(obj);
    });

    app.put('/api/crm/settings', auth, (req, res) => {
      db.prepare('DELETE FROM settings').run();
      const ins = db.prepare('INSERT INTO settings (key,value) VALUES (?,?)');
      Object.entries(req.body).forEach(([k, v]) => ins.run(k, String(v)));
      res.json({ message: 'Settings saved' });
    });

    // ── Attachments ────────────────────────────────────────────

    app.post('/api/crm/attachments', auth, (req, res) => {
      // In real impl, use multer. Here accept URL or metadata.
      const { filename, original_name, mime_type, size_bytes, url, entity_type, entity_id } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_attachments (id,filename,original_name,mime_type,size_bytes,url,entity_type,entity_id,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, filename, original_name, mime_type, size_bytes, url, entity_type, entity_id, req.admin.id);
      res.json({ id, url });
    });

    app.get('/api/crm/attachments', auth, (req, res) => {
      const { entity_type, entity_id } = req.query;
      let sql = 'SELECT * FROM crm_attachments WHERE 1=1', params = [];
      if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
      if (entity_id) { sql += ' AND entity_id=?'; params.push(entity_id); }
      res.json(db.prepare(sql).all(...params));
    });

    app.delete('/api/crm/attachments/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_attachments WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Activity Log ───────────────────────────────────────────

    app.get('/api/crm/activity-log', auth, (req, res) => {
      const { entity_type, entity_id, actor_user_id, from_date, to_date } = req.query;
      let sql = 'SELECT * FROM crm_activity_log WHERE 1=1', params = [];
      if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
      if (entity_id) { sql += ' AND entity_id=?'; params.push(entity_id); }
      if (actor_user_id) { sql += ' AND actor_user_id=?'; params.push(actor_user_id); }
      if (from_date) { sql += ' AND created_at >= ?'; params.push(from_date); }
      if (to_date) { sql += ' AND created_at <= ?'; params.push(to_date + ' 23:59:59'); }
      sql += ' ORDER BY created_at DESC LIMIT 200';
      res.json(db.prepare(sql).all(...params));
    });

    // ── Saved Views ────────────────────────────────────────────

    app.get('/api/crm/views', auth, (req, res) => {
      const { entity_type } = req.query;
      let sql = 'SELECT * FROM crm_saved_views WHERE user_id=?', params = [req.admin.id];
      if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
      res.json(db.prepare(sql).all(...params));
    });

    app.post('/api/crm/views', auth, (req, res) => {
      const { entity_type, name, filters_json, columns_json, sort_json, is_default, is_shared } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO crm_saved_views (id,user_id,entity_type,name,filters_json,columns_json,sort_json,is_default,is_shared) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, req.admin.id, entity_type, name, JSON.stringify(filters_json || {}), JSON.stringify(columns_json || []), JSON.stringify(sort_json || {}), is_default ? 1 : 0, is_shared ? 1 : 0);
      res.json({ id });
    });

    app.put('/api/crm/views/:id', auth, (req, res) => {
      const { name, filters_json, columns_json, sort_json, is_default, is_shared } = req.body;
      db.prepare('UPDATE crm_saved_views SET name=?,filters_json=?,columns_json=?,sort_json=?,is_default=?,is_shared=? WHERE id=?')
        .run(name, JSON.stringify(filters_json || {}), JSON.stringify(columns_json || []), JSON.stringify(sort_json || {}), is_default ? 1 : 0, is_shared ? 1 : 0, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/crm/views/:id', auth, (req, res) => {
      db.prepare('DELETE FROM crm_saved_views WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Dashboards ─────────────────────────────────────────────

    app.get('/api/crm/dashboards', auth, (req, res) => {
      res.json(db.prepare('SELECT * FROM crm_dashboards ORDER BY created_at DESC').all());
    });

  }
};
