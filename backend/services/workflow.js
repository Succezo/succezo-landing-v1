const { db } = require('../config/database');

const workflows = new Map();

function defineWorkflow(name, definition) {
  const existing = workflows.get(name);
  if (existing) return null;
  workflows.set(name, { ...definition, name, createdAt: new Date().toISOString() });
  return workflows.get(name);
}

function getWorkflow(name) {
  return workflows.get(name) || null;
}

function listWorkflows() {
  return Array.from(workflows.values());
}

async function executeWorkflow(name, context) {
  const workflow = workflows.get(name);
  if (!workflow) throw new Error(`Workflow not found: ${name}`);

  const result = { workflow: name, steps: [], status: 'success', context };

  for (const step of workflow.steps) {
    try {
      const stepResult = await executeStep(step, context);
      result.steps.push({ step: step.name, status: 'success', result: stepResult });
    } catch (err) {
      result.steps.push({ step: step.name, status: 'error', error: err.message });
      if (step.required) {
        result.status = 'failed';
        break;
      }
    }
  }

  await db.run(
    'INSERT INTO workflow_runs (workflow_name, status, steps, context) VALUES (?, ?, ?, ?)',
    [name, result.status, JSON.stringify(result.steps), JSON.stringify(context)]
  );

  return result;
}

async function executeStep(step, context) {
  if (step.type === 'action') {
    return { action: step.action, performed: true };
  }
  if (step.type === 'condition') {
    const passed = true;
    return { condition: step.condition, passed };
  }
  return { type: step.type };
}

module.exports = { defineWorkflow, getWorkflow, listWorkflows, executeWorkflow };
